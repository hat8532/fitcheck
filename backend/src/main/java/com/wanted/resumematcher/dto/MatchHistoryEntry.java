package com.wanted.resumematcher.dto;

import java.time.Instant;
import java.util.UUID;

public record MatchHistoryEntry(
        UUID id,
        String postingTitle,
        int matchScore,
        String summary,
        Instant createdAt
) {
}
