package com.wanted.resumematcher.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Deque;
import java.util.Map;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

/** 요청 제한 필터: IP + 경로별 60초 슬라이딩 윈도우. */
class RateLimitFilterTest {

    RateLimitFilter filter = new RateLimitFilter(8, 20);

    private MockHttpServletResponse call(String method, String path, String ip) throws Exception {
        return call(method, path, ip, null);
    }

    private MockHttpServletResponse call(String method, String path, String ip, String forwardedFor) throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest(method, path);
        req.setRequestURI(path);
        req.setRemoteAddr(ip);
        if (forwardedFor != null) req.addHeader("X-Forwarded-For", forwardedFor);
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());
        return res;
    }

    @Test
    void 분석_요청은_1분에_8회까지_통과하고_9번째는_429와_Retry_After를_응답한다() throws Exception {
        for (int i = 1; i <= 8; i++) {
            assertEquals(200, call("POST", "/api/match", "1.1.1.1").getStatus(), i + "번째 요청");
        }
        MockHttpServletResponse ninth = call("POST", "/api/match", "1.1.1.1");

        assertEquals(429, ninth.getStatus());
        assertEquals("60", ninth.getHeader("Retry-After"));
    }

    @Test
    void 공고_추출은_분당_20회까지_통과하고_21번째는_차단된다() throws Exception {
        for (int i = 1; i <= 20; i++) {
            assertEquals(200, call("POST", "/api/extract-jd", "1.1.1.1").getStatus());
        }
        assertEquals(429, call("POST", "/api/extract-jd", "1.1.1.1").getStatus());
    }

    @Test
    void 다른_IP와_다른_경로는_각자_따로_센다() throws Exception {
        for (int i = 0; i < 8; i++) call("POST", "/api/match", "1.1.1.1");
        assertEquals(429, call("POST", "/api/match", "1.1.1.1").getStatus());

        assertEquals(200, call("POST", "/api/match", "2.2.2.2").getStatus());       // 다른 IP
        assertEquals(200, call("POST", "/api/extract-jd", "1.1.1.1").getStatus());  // 같은 IP, 다른 경로
    }

    @Test
    void 제한_대상이_아닌_요청은_횟수와_상관없이_통과한다() throws Exception {
        for (int i = 0; i < 30; i++) {
            assertEquals(200, call("GET", "/api/match", "1.1.1.1").getStatus());       // GET
            assertEquals(200, call("POST", "/api/history", "1.1.1.1").getStatus());   // 제한 없는 경로
        }
    }

    @Test
    @SuppressWarnings("unchecked")
    void 육십초가_지나면_다시_요청할_수_있다() throws Exception {
        for (int i = 0; i < 8; i++) call("POST", "/api/match", "1.1.1.1");
        assertEquals(429, call("POST", "/api/match", "1.1.1.1").getStatus());

        // 기록된 시각을 61초 전으로 당겨서 시간 경과를 재현
        Map<String, Deque<Long>> hits = (Map<String, Deque<Long>>) ReflectionTestUtils.getField(filter, "hits");
        Deque<Long> window = hits.get("1.1.1.1|/api/match");
        long old = System.currentTimeMillis() - 61_000;
        int n = window.size();
        window.clear();
        for (int i = 0; i < n; i++) window.addLast(old);

        assertEquals(200, call("POST", "/api/match", "1.1.1.1").getStatus());
    }

    @Test
    void 동시에_100개_요청이_와도_정확히_8개만_통과한다() throws Exception {
        int n = 100;
        ExecutorService pool = Executors.newFixedThreadPool(n);
        CountDownLatch ready = new CountDownLatch(n), go = new CountDownLatch(1);
        AtomicInteger ok = new AtomicInteger(), blocked = new AtomicInteger();
        for (int i = 0; i < n; i++) {
            pool.submit(() -> {
                ready.countDown();
                go.await();
                int status = call("POST", "/api/match", "9.9.9.9").getStatus();
                (status == 200 ? ok : blocked).incrementAndGet();
                return null;
            });
        }
        ready.await();
        go.countDown();
        pool.shutdown();
        assertTrue(pool.awaitTermination(30, TimeUnit.SECONDS));

        System.out.printf("[동시 100건] 통과 %d / 차단 %d%n", ok.get(), blocked.get());
        assertEquals(8, ok.get());
        assertEquals(92, blocked.get());
    }

    /** 현재 동작 기록(한계): X-Forwarded-For를 보지 않아, 프록시 뒤에서는 모든 사용자가 한 IP로 계산된다. */
    @Test
    void 프록시_뒤에서는_서로_다른_사용자도_같은_IP로_계산된다_현재_동작() throws Exception {
        for (int i = 1; i <= 8; i++) {
            call("POST", "/api/match", "127.0.0.1", "203.0.113." + i);   // 서로 다른 실제 사용자 8명
        }
        MockHttpServletResponse ninthUser = call("POST", "/api/match", "127.0.0.1", "203.0.113.99");  // 처음 온 9번째 사용자

        assertEquals(429, ninthUser.getStatus());   // 한 번도 안 쓴 사용자인데도 차단됨
    }
}
