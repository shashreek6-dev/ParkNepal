package com.parknepal.security;

import com.parknepal.domain.Device;
import com.parknepal.repo.DeviceRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Protects /api/worker/** with two headers: X-Device-Id and X-Api-Key.
 * Deliberately simple for a first version. Upgrade path: Spring Security + JWT.
 */
@Component
public class DeviceAuthFilter extends OncePerRequestFilter {
    public static final String ATTR = "authDevice";
    private final DeviceRepository devices;

    public DeviceAuthFilter(DeviceRepository devices) { this.devices = devices; }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/worker/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String id = req.getHeader("X-Device-Id");
        String key = req.getHeader("X-Api-Key");
        Device device = (id == null || key == null) ? null : devices.findById(id).orElse(null);
        boolean ok = device != null && MessageDigest.isEqual(
                sha256Hex(key).getBytes(StandardCharsets.UTF_8), device.getApiKeyHash().getBytes(StandardCharsets.UTF_8));
        if (!ok) {
            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            res.setContentType("application/json");
            res.getWriter().write("{\"error\":\"invalid device credentials\"}");
            return;
        }
        req.setAttribute(ATTR, device);
        chain.doFilter(req, res);
    }

    public static String sha256Hex(String s) {
        try {
            return TicketVerifier.toHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
