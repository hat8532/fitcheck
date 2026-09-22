package com.wanted.resumematcher.dto;

import jakarta.validation.constraints.NotBlank;

public record MatchRequest(
        @NotBlank(message = "이력서 내용을 입력해주세요.") String resumeText,
        @NotBlank(message = "채용공고 내용을 입력해주세요.") String jobDescription
) {
}
