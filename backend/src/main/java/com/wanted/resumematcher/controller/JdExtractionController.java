package com.wanted.resumematcher.controller;

import com.wanted.resumematcher.dto.ExtractJdRequest;
import com.wanted.resumematcher.dto.ExtractJdResponse;
import com.wanted.resumematcher.service.JdExtractionService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class JdExtractionController {

    private final JdExtractionService jdExtractionService;

    public JdExtractionController(JdExtractionService jdExtractionService) {
        this.jdExtractionService = jdExtractionService;
    }

    @PostMapping("/api/extract-jd")
    public ExtractJdResponse extract(@Valid @RequestBody ExtractJdRequest request) {
        return jdExtractionService.extract(request.url());
    }
}
