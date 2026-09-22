package com.wanted.resumematcher.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wanted.resumematcher.dto.ExtractJdResponse;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class JdExtractionService {

    private static final Logger log = LoggerFactory.getLogger(JdExtractionService.class);
    private static final int MIN_LIKELY_COMPLETE_LENGTH = 200;
    private static final int MAX_TEXT_LENGTH = 8000;
    private static final Pattern WANTED_JOB_PATH = Pattern.compile("^/(?:[a-z]{2}/)?wd/(\\d+)");
    private static final String USER_AGENT = "Mozilla/5.0 (compatible; FitCheckBot/1.0)";

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${wanted.api-base:https://www.wanted.co.kr/api/v4/jobs}")
    private String wantedApiBase;

    public ExtractJdResponse extract(String url) {
        URI uri = validateUrl(url);

        ExtractJdResponse wanted = extractFromWanted(uri);
        if (wanted != null) {
            return wanted;
        }

        Document doc;
        try {
            doc = Jsoup.connect(uri.toString())
                    .userAgent(USER_AGENT)
                    .timeout(8000)
                    .get();
        } catch (Exception e) {
            throw new IllegalStateException("이 링크에서 내용을 가져오지 못했어요. 공고 내용을 직접 붙여넣어 주세요.", e);
        }

        String text = doc.body() != null ? doc.body().text() : "";
        boolean likelyIncomplete = text.trim().length() < MIN_LIKELY_COMPLETE_LENGTH;
        if (text.length() > MAX_TEXT_LENGTH) {
            text = text.substring(0, MAX_TEXT_LENGTH);
        }
        return new ExtractJdResponse(text, likelyIncomplete);
    }

    private ExtractJdResponse extractFromWanted(URI uri) {
        String host = uri.getHost();
        if (host == null || !(host.equals("wanted.co.kr") || host.endsWith(".wanted.co.kr"))) {
            return null;
        }
        Matcher m = WANTED_JOB_PATH.matcher(uri.getPath() == null ? "" : uri.getPath());
        if (!m.find()) {
            return null;
        }

        String id = m.group(1);
        try {
            return fetchFromWantedApi(id);
        } catch (Exception e) {
            log.warn("원티드 API 조회 실패, HTML 요약 데이터로 대체합니다: {}", e.getMessage());
        }
        ExtractJdResponse fallback = fetchFromWantedHtml(id);
        if (fallback != null) {
            return fallback;
        }
        throw new IllegalStateException("원티드 공고를 가져오지 못했어요. 공고 내용을 직접 붙여넣어 주세요.");
    }

    private ExtractJdResponse fetchFromWantedApi(String id) throws Exception {
        String body;
        try {
            body = Jsoup.connect(wantedApiBase + "/" + id)
                    .userAgent(USER_AGENT)
                    .ignoreContentType(true)
                    .timeout(8000)
                    .execute()
                    .body();
        } catch (Exception e) {
            throw new IllegalStateException("원티드 공고를 가져오지 못했어요. 공고 내용을 직접 붙여넣어 주세요.", e);
        }

        JsonNode job;
        try {
            JsonNode root = objectMapper.readTree(body);
            job = root.has("job") ? root.get("job") : root;
        } catch (Exception e) {
            throw new IllegalStateException("원티드 공고를 해석하지 못했어요. 공고 내용을 직접 붙여넣어 주세요.", e);
        }

        JsonNode detail = job.path("detail");
        List<String> parts = new ArrayList<>();
        parts.add("[공고 제목] " + job.path("position").asText("") + " / " + job.path("company").path("name").asText(""));
        addSection(parts, "합류할 팀 소개", detail.path("intro"));
        addSection(parts, "주요 업무", detail.path("main_tasks"));
        addSection(parts, "자격 요건", detail.path("requirements"));
        addSection(parts, "우대 사항", detail.path("preferred_points"));
        addSection(parts, "혜택 및 복지", detail.path("benefits"));

        List<String> tags = new ArrayList<>();
        job.path("skill_tags").forEach(t -> {
            String title = t.path("title").asText("");
            if (!title.isBlank()) {
                tags.add(title);
            }
        });
        if (!tags.isEmpty()) {
            parts.add("[기술 태그] " + String.join(", ", tags));
        }

        String due = job.path("due_time").asText("");
        parts.add("[지원 마감] " + (due.isBlank() || "null".equals(due) ? "상시/채용시 마감" : due));

        String text = String.join("\n\n", parts);
        if (text.length() > MAX_TEXT_LENGTH) {
            text = text.substring(0, MAX_TEXT_LENGTH);
        }
        boolean hasBody = !detail.path("requirements").asText("").isBlank() || !detail.path("main_tasks").asText("").isBlank();
        if (!hasBody) {
            throw new IllegalStateException("공고 본문이 비어 있습니다.");
        }
        return new ExtractJdResponse(text, false);
    }

    private ExtractJdResponse fetchFromWantedHtml(String id) {
        try {
            Document doc = Jsoup.connect("https://www.wanted.co.kr/wd/" + id)
                    .userAgent(USER_AGENT)
                    .timeout(8000)
                    .get();
            for (var script : doc.select("script[type=application/ld+json]")) {
                JsonNode node = objectMapper.readTree(script.data());
                if (!"JobPosting".equals(node.path("@type").asText())) {
                    continue;
                }
                String description = node.path("description").asText("").trim();
                if (description.length() < 30) {
                    continue;
                }
                List<String> parts = new ArrayList<>();
                parts.add("[공고 제목] " + node.path("title").asText("") + " / "
                        + node.path("hiringOrganization").path("name").asText(""));
                parts.add("[공고 요약]\n" + description);
                String due = node.path("validThrough").asText("");
                parts.add("[지원 마감] " + (due.isBlank() ? "상시/채용시 마감" : due.substring(0, Math.min(10, due.length()))));
                parts.add("[참고] 공고 요약 정보만 가져왔어요. 자격요건·우대사항이 빠졌을 수 있으니 필요하면 직접 보완해주세요.");
                String text = String.join("\n\n", parts);
                return new ExtractJdResponse(text.length() > MAX_TEXT_LENGTH ? text.substring(0, MAX_TEXT_LENGTH) : text, false);
            }
        } catch (Exception e) {
            log.warn("원티드 HTML 요약 조회도 실패: {}", e.getMessage());
        }
        return null;
    }

    private void addSection(List<String> parts, String title, JsonNode node) {
        String value = node.asText("").trim();
        if (!value.isEmpty()) {
            parts.add("[" + title + "]\n" + value);
        }
    }

    private URI validateUrl(String url) {
        URI uri;
        try {
            uri = new URI(url.trim());
        } catch (URISyntaxException e) {
            throw new IllegalArgumentException("URL 형식이 올바르지 않습니다.");
        }

        String scheme = uri.getScheme();
        if (scheme == null || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))) {
            throw new IllegalArgumentException("http/https URL만 지원합니다.");
        }

        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("URL 형식이 올바르지 않습니다.");
        }

        try {
            InetAddress addr = InetAddress.getByName(host);
            if (addr.isLoopbackAddress() || addr.isSiteLocalAddress()
                    || addr.isLinkLocalAddress() || addr.isAnyLocalAddress()) {
                throw new IllegalArgumentException("내부/사설 네트워크 주소는 허용되지 않습니다.");
            }
        } catch (UnknownHostException e) {
            throw new IllegalArgumentException("호스트를 확인할 수 없습니다.");
        }

        return uri;
    }
}
