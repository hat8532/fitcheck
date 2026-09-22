package com.wanted.resumematcher.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MILLIS = 60_000L;

    private final int matchLimit;
    private final int extractLimit;
    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    public RateLimitFilter(@Value("${app.rate-limit.match-per-minute:8}") int matchLimit,
                           @Value("${app.rate-limit.extract-per-minute:20}") int extractLimit) {
        this.matchLimit = matchLimit;
        this.extractLimit = extractLimit;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || limitFor(request.getRequestURI()) < 0;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        int limit = limitFor(path);
        long now = System.currentTimeMillis();

        Deque<Long> window = hits.computeIfAbsent(request.getRemoteAddr() + "|" + path, k -> new ArrayDeque<>());
        boolean allowed;
        synchronized (window) {
            while (!window.isEmpty() && now - window.peekFirst() > WINDOW_MILLIS) {
                window.pollFirst();
            }
            allowed = window.size() < limit;
            if (allowed) {
                window.addLast(now);
            }
        }

        if (hits.size() > 10_000) {
            hits.entrySet().removeIf(e -> e.getValue().isEmpty());
        }

        if (!allowed) {
            response.setStatus(429);
            response.setHeader("Retry-After", "60");
            response.setContentType("application/json;charset=UTF-8");
            response.getOutputStream().write(
                    "{\"error\":\"요청이 너무 많아요. 1분 정도 후에 다시 시도해주세요.\"}".getBytes(StandardCharsets.UTF_8));
            return;
        }
        chain.doFilter(request, response);
    }

    private int limitFor(String path) {
        if ("/api/match".equals(path)) {
            return matchLimit;
        }
        if ("/api/extract-jd".equals(path)) {
            return extractLimit;
        }
        return -1;
    }
}
