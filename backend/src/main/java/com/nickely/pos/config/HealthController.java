package com.nickely.pos.config;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Endpoint ligero que usa iniciar-nickely.bat para saber cuándo el backend ya arrancó. */
@RestController
public class HealthController {

    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of("estado", "ok");
    }
}
