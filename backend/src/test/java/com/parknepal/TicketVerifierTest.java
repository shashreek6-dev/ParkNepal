package com.parknepal;

import com.parknepal.security.TicketVerifier;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;

import static org.junit.jupiter.api.Assertions.*;

/** Simulates what the phone does: P-256 key, ECDSA over SHA-256, raw r||s signature, uncompressed public point. */
class TicketVerifierTest {
    static KeyPair pair, other;
    static final String PAYLOAD = "v1|T-abc123|4|dev-1a2b|1764325800|BIKE";

    @BeforeAll static void keys() throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(new ECGenParameterSpec("secp256r1"));
        pair = g.generateKeyPair();
        other = g.generateKeyPair();
    }

    static String publicHex(KeyPair kp) {
        ECPublicKey pk = (ECPublicKey) kp.getPublic();
        byte[] out = new byte[65]; out[0] = 4;
        byte[] x = pk.getW().getAffineX().toByteArray(), y = pk.getW().getAffineY().toByteArray();
        for (int i = 0; i < 32; i++) {
            out[32 - i] = i < x.length ? x[x.length - 1 - i] : 0;
            out[64 - i] = i < y.length ? y[y.length - 1 - i] : 0;
        }
        return TicketVerifier.toHex(out);
    }

    static String sign(String payload) throws Exception {
        Signature s = Signature.getInstance("SHA256withECDSAinP1363Format");
        s.initSign(pair.getPrivate());
        s.update(payload.getBytes(StandardCharsets.UTF_8));
        return TicketVerifier.toHex(s.sign());
    }

    @Test void validSignatureAccepted() throws Exception {
        assertTrue(TicketVerifier.verify(PAYLOAD, sign(PAYLOAD), publicHex(pair)));
    }

    @Test void tamperedPayloadRejected() throws Exception {
        String sig = sign(PAYLOAD);
        assertFalse(TicketVerifier.verify(PAYLOAD.replace("BIKE", "CAR!"), sig, publicHex(pair)));
        assertFalse(TicketVerifier.verify(PAYLOAD.replace("1764325800", "1764329999"), sig, publicHex(pair)));
    }

    @Test void wrongKeyRejected() throws Exception {
        assertFalse(TicketVerifier.verify(PAYLOAD, sign(PAYLOAD), publicHex(other)));
    }

    @Test void garbageNeverThrows() throws Exception {
        assertFalse(TicketVerifier.verify(PAYLOAD, "zz", "00"));
        assertFalse(TicketVerifier.verify(PAYLOAD, sign(PAYLOAD), "04" + "11".repeat(64)));   // point not on the curve
    }

    @Test void payloadParses() {
        var t = TicketVerifier.parse(PAYLOAD);
        assertEquals("T-abc123", t.ticketId());
        assertEquals(4, t.lotId());
        assertEquals("BIKE", t.vehicleType());
        assertEquals(1764325800L, t.issuedAtEpochSec());
        assertThrows(IllegalArgumentException.class, () -> TicketVerifier.parse("v2|a|b"));
    }
}
