package com.wanted.resumematcher.controller;

import com.wanted.resumematcher.dto.MatchHistoryEntry;
import com.wanted.resumematcher.dto.MatchRequest;
import com.wanted.resumematcher.dto.MatchResponse;
import com.wanted.resumematcher.dto.MatchResult;
import com.wanted.resumematcher.repository.MatchHistoryRepository;
import com.wanted.resumematcher.service.GeminiService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
public class MatchController {

    private static final Logger log = LoggerFactory.getLogger(MatchController.class);

    private final GeminiService geminiService;
    private final MatchHistoryRepository matchHistoryRepository;
    private final boolean historyEnabled;

    public MatchController(GeminiService geminiService,
                           MatchHistoryRepository matchHistoryRepository,
                           @Value("${app.history.enabled}") boolean historyEnabled) {
        this.geminiService = geminiService;
        this.matchHistoryRepository = matchHistoryRepository;
        this.historyEnabled = historyEnabled;
    }

    @PostMapping("/api/match")
    public MatchResponse match(@Valid @RequestBody MatchRequest request,
                               @RequestHeader(value = "X-Client-Id", required = false) String clientId) {
        MatchResult result = geminiService.analyze(request.resumeText(), request.jobDescription());
        UUID id = null;
        if (historyEnabled && isValidClientId(clientId)) {
            try {
                id = matchHistoryRepository.save(clientId, result);
            } catch (Exception e) {
                log.warn("매칭 결과 저장 실패: {}", e.getMessage());
            }
        }
        return new MatchResponse(id, result);
    }

    @GetMapping("/api/match/history")
    public List<MatchHistoryEntry> history(@RequestParam(defaultValue = "20") int limit,
                                           @RequestHeader(value = "X-Client-Id", required = false) String clientId) {
        if (!historyEnabled || !isValidClientId(clientId)) {
            return List.of();
        }
        return matchHistoryRepository.findRecent(clientId, Math.min(Math.max(limit, 1), 50));
    }

    @GetMapping("/api/match/{id}")
    public ResponseEntity<MatchResult> byId(@PathVariable UUID id) {
        if (!historyEnabled) {
            return ResponseEntity.notFound().build();
        }
        return matchHistoryRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private boolean isValidClientId(String clientId) {
        return clientId != null && clientId.matches("[A-Za-z0-9-]{16,64}");
    }
}
