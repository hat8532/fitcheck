package com.wanted.resumematcher.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.net.URI;

import static org.junit.jupiter.api.Assertions.*;

/** 공고 URL 검증(SSRF 방어): 네트워크 호출 없이 validateUrl만 직접 검증한다. */
class JdExtractionSsrfTest {

    JdExtractionService service = new JdExtractionService();

    private URI validate(String url) throws Exception {
        Method m = JdExtractionService.class.getDeclaredMethod("validateUrl", String.class);
        m.setAccessible(true);
        try {
            return (URI) m.invoke(service, url);
        } catch (InvocationTargetException e) {
            throw (Exception) e.getCause();
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "http://127.0.0.1/admin",          // 루프백
            "http://localhost:8080/",          // 루프백 이름
            "http://[::1]/",                   // IPv6 루프백
            "http://10.0.0.5/",                // 사설망 (10.x)
            "http://172.16.0.1/",              // 사설망 (172.16.x)
            "http://192.168.0.1/",             // 사설망 (192.168.x)
            "http://169.254.169.254/latest/meta-data/",   // 클라우드 메타데이터 (링크 로컬)
            "http://0.0.0.0/",                 // 모든 주소
            "http://2130706433/",              // 127.0.0.1을 10진수로 표기
            "http://[::ffff:127.0.0.1]/"       // IPv4-mapped IPv6 루프백
    })
    void 내부_사설_주소는_거부한다(String url) {
        IllegalArgumentException e = assertThrows(IllegalArgumentException.class, () -> validate(url));
        System.out.println("[거부] " + url + " -> " + e.getMessage());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "file:///etc/passwd",
            "ftp://example.com/a",
            "gopher://example.com/",
            "javascript:alert(1)",
            "not a url",
            ""
    })
    void http_https가_아니거나_형식이_틀리면_거부한다(String url) {
        assertThrows(IllegalArgumentException.class, () -> validate(url));
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://93.184.216.34/", "https://8.8.8.8/"})
    void 공인_IP는_통과한다(String url) throws Exception {
        assertNotNull(validate(url));
    }

    /** 현재 동작 기록(한계): 사설망 판정 범위 밖의 주소(100.64.0.0/10, 공유 주소 공간)는 통과한다. */
    @Test
    void 공유_주소_공간_100_64_x_x는_현재_통과한다_현재_동작() throws Exception {
        assertNotNull(validate("http://100.64.0.1/"));
    }
}
