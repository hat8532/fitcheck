package com.wanted.resumematcher.dto;

import jakarta.validation.constraints.NotBlank;

public record ExtractJdRequest(@NotBlank(message = "URL을 입력해주세요.") String url) {
}
