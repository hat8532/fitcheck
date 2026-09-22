package com.wanted.resumematcher.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;

import java.util.UUID;

public record MatchResponse(UUID id, @JsonUnwrapped MatchResult result) {
}
