package com.wanted.resumematcher.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wanted.resumematcher.dto.MatchResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    private static final Logger log = LoggerFactory.getLogger(GeminiService.class);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final List<String> models;

    public GeminiService(@Value("${gemini.api-key}") String apiKey,
                          @Value("${gemini.models}") List<String> models) {
        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(30));
        this.restClient = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com")
                .requestFactory(requestFactory)
                .build();
        this.objectMapper = new ObjectMapper();
        this.apiKey = apiKey;
        this.models = models;
    }

    public MatchResult analyze(String resumeText, String jobDescription) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("GEMINI_API_KEY가 설정되지 않았습니다.");
        }

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", buildPrompt(resumeText, jobDescription))))
                ),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json",
                        "responseSchema", responseSchema()
                )
        );

        GeminiResponse response = callWithRetry(requestBody);

        String json = response.candidates().get(0).content().parts().get(0).text();
        try {
            return objectMapper.readValue(json, MatchResult.class);
        } catch (Exception e) {
            throw new IllegalStateException("Gemini 응답을 파싱하지 못했습니다: " + json, e);
        }
    }

    private GeminiResponse callWithRetry(Map<String, Object> requestBody) {
        int attemptsPerModel = 2;
        RestClientException lastError = null;
        for (String model : models) {
            for (int attempt = 1; attempt <= attemptsPerModel; attempt++) {
                try {
                    return restClient.post()
                            .uri("/v1beta/models/{model}:generateContent?key={apiKey}", model, apiKey)
                            .body(requestBody)
                            .retrieve()
                            .body(GeminiResponse.class);
                } catch (RestClientException e) {
                    lastError = e;
                    log.warn("Gemini 호출 실패 (model {}, attempt {}/{}): {}", model, attempt, attemptsPerModel, e.getMessage());
                }
            }
        }
        throw new IllegalStateException("Gemini API 호출에 실패했습니다. 잠시 후 다시 시도해주세요.", lastError);
    }

    private String buildPrompt(String resumeText, String jobDescription) {
        return """
                당신은 채용 전문가이자 커리어 코치입니다. 아래 이력서와 채용공고를 비교해서 지원자가 이 공고에 얼마나 적합한지 종합적으로 분석해주세요.

                [이력서]
                %s

                [채용공고]
                %s

                다음 기준으로 분석해주세요:
                - postingTitle: 채용공고의 회사명과 포지션명을 "회사 - 포지션" 형식으로 짧게. 회사명을 알 수 없으면 포지션명만 쓰고("미기재" 같은 말은 쓰지 않음), 둘 다 알 수 없으면 빈 문자열("")
                - matchScore: 0~100 사이 전체 정합도 점수
                - categoryScores: 채용공고의 핵심 요구사항을 5~8개 항목(예: 필수 기술 스택, 우대 기술 스택, 경력/연차, 도메인 경험, 아키텍처/설계, 협업/커뮤니케이션, 문제해결 등 채용공고에 맞게 직접 선정)으로 나누어 각각 0~100 점수와 1문장 평가. 가능한 한 8개에 가깝게 세분화해주세요.
                - standardScores: 어떤 공고든 동일한 5개 기준으로 0~100 점수 (여러 공고를 나란히 비교하기 위한 값). skillFit=직무 역량·기술 적합도, experienceFit=경력·연차 적합도, domainFit=산업·도메인 이해도, collaborationFit=협업·커뮤니케이션 적합도, growthFit=성장 가능성·학습 의지
                - matchedSkills: 이력서에서 채용공고 요구사항과 일치하는 역량/키워드 목록
                - missingSkills: 채용공고에서 요구하지만 이력서에 부족한 역량과, 각 역량을 보완할 구체적인 제안
                - informationGaps: 채용공고가 요구/확인하는 정보인데 이력서에 아예 언급이 없거나 불명확한 항목들 (예: "총 경력 연차 미기재", "필수로 요구하는 자격증 보유 여부 불명" 등). 없으면 빈 배열.
                - applicationDeadline: 채용공고 텍스트에 지원 마감일이 명시적으로 적혀 있으면 그 문구를 그대로 반환 (예: "2026-09-30까지", "채용시 마감"). 명시되어 있지 않으면 반드시 빈 문자열("")을 반환하고 임의로 날짜를 추측하지 마세요.
                - coverLetterKeywords: 이 지원자가 자기소개서에 강조하면 좋을, 채용공고에 맞춘 구체적인 키워드/문구 5~8개
                - interviewQuestions: 이 지원자가 받을 만한 예상 면접 질문 3~5개와, 각 질문에 대한 답변 준비 팁 1문장
                - summary: 전체 총평 2~3문장
                """.formatted(resumeText, jobDescription);
    }

    private Map<String, Object> responseSchema() {
        Map<String, Object> categoryScoreItem = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "category", Map.of("type", "STRING"),
                        "score", Map.of("type", "INTEGER"),
                        "comment", Map.of("type", "STRING")
                ),
                "required", List.of("category", "score", "comment")
        );

        Map<String, Object> skillGapItem = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "skill", Map.of("type", "STRING"),
                        "suggestion", Map.of("type", "STRING")
                ),
                "required", List.of("skill", "suggestion")
        );

        Map<String, Object> interviewQuestionItem = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "question", Map.of("type", "STRING"),
                        "tip", Map.of("type", "STRING")
                ),
                "required", List.of("question", "tip")
        );

        Map<String, Object> properties = new HashMap<>();
        properties.put("postingTitle", Map.of("type", "STRING"));
        properties.put("matchScore", Map.of("type", "INTEGER"));
        properties.put("categoryScores", Map.of("type", "ARRAY", "items", categoryScoreItem));
        Map<String, Object> standardScoreProps = new HashMap<>();
        for (String key : List.of("skillFit", "experienceFit", "domainFit", "collaborationFit", "growthFit")) {
            standardScoreProps.put(key, Map.of("type", "INTEGER"));
        }
        properties.put("standardScores", Map.of(
                "type", "OBJECT",
                "properties", standardScoreProps,
                "required", List.of("skillFit", "experienceFit", "domainFit", "collaborationFit", "growthFit")));
        properties.put("matchedSkills", Map.of("type", "ARRAY", "items", Map.of("type", "STRING")));
        properties.put("missingSkills", Map.of("type", "ARRAY", "items", skillGapItem));
        properties.put("informationGaps", Map.of("type", "ARRAY", "items", Map.of("type", "STRING")));
        properties.put("applicationDeadline", Map.of("type", "STRING"));
        properties.put("coverLetterKeywords", Map.of("type", "ARRAY", "items", Map.of("type", "STRING")));
        properties.put("interviewQuestions", Map.of("type", "ARRAY", "items", interviewQuestionItem));
        properties.put("summary", Map.of("type", "STRING"));

        return Map.of(
                "type", "OBJECT",
                "properties", properties,
                "required", List.of("postingTitle", "matchScore", "categoryScores", "standardScores", "matchedSkills", "missingSkills",
                        "informationGaps", "applicationDeadline", "coverLetterKeywords", "interviewQuestions", "summary")
        );
    }

    private record GeminiResponse(List<Candidate> candidates) {
        record Candidate(Content content) {
        }

        record Content(List<Part> parts) {
        }

        record Part(String text) {
        }
    }
}
