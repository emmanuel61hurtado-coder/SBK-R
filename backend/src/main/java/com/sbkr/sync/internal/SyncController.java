package com.sbkr.sync.internal;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1")
class SyncController {

    record Push(@NotNull @Size(min = 1, max = 100) List<SyncService.Change> changes) {}

    record Pushed(List<SyncService.Result> results) {}

    private final SyncService sync;

    SyncController(SyncService sync) {
        this.sync = sync;
    }

    @GetMapping("/sync/changes")
    SyncService.Page changes(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) long since,
            @RequestParam(defaultValue = "200") @Min(1) @Max(500) int limit) {
        return sync.changes(user(jwt), since, limit);
    }

    @PostMapping("/sync/changes")
    Pushed push(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Push body) {
        return new Pushed(sync.push(user(jwt), body.changes()));
    }

    @PutMapping("/sync/rides/{rideId}/samples/{index}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void putSamples(@AuthenticationPrincipal Jwt jwt, @PathVariable String rideId, @PathVariable int index,
            @RequestBody JsonNode samples) {
        sync.putSamples(user(jwt), rideId, index, samples);
    }

    @GetMapping(value = "/sync/rides/{rideId}/samples/{index}", produces = MediaType.APPLICATION_JSON_VALUE)
    String samples(@AuthenticationPrincipal Jwt jwt, @PathVariable String rideId, @PathVariable int index) {
        return sync.samples(user(jwt), rideId, index);
    }

    @GetMapping("/me/export")
    Map<String, Object> export(@AuthenticationPrincipal Jwt jwt) {
        UUID user = user(jwt);
        return Map.of("records", sync.export(user, "records"), "samples", sync.export(user, "samples"));
    }

    private static UUID user(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
