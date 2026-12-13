package com.parknepal.security;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPublicKeySpec;
import java.util.Arrays;

/**
 * Checks tickets signed OFFLINE by a worker's phone.
 *
 * Ticket payload : v1|ticketId|lotId|deviceId|issuedAtEpochSeconds|vehicleType
 * Signature      : ECDSA P-256 over SHA-256(UTF-8 payload), 64 bytes (r||s), hex encoded
 * Public key     : uncompressed P-256 point (0x04 || X || Y), 65 bytes, hex encoded
 *
 * These formats are exactly what @noble/curves produces in the mobile app.
 */
public final class TicketVerifier {

    public record Ticket(String version, String ticketId, long lotId, String deviceId,
                         long issuedAtEpochSec, String vehicleType) {}

    private TicketVerifier() {}

    public static Ticket parse(String payload) {
        String[] p = payload.split("\\|", -1);
        if (p.length != 6 || !"v1".equals(p[0])) throw new IllegalArgumentException("Bad ticket payload");
        return new Ticket(p[0], p[1], Long.parseLong(p[2]), p[3], Long.parseLong(p[4]), p[5]);
    }

    public static boolean verify(String payload, String signatureHex, String publicKeyHex) {
        try {
            byte[] pub = fromHex(publicKeyHex);
            byte[] sig = fromHex(signatureHex);
            if (pub.length != 65 || pub[0] != 0x04 || sig.length != 64) return false;

            BigInteger x = new BigInteger(1, Arrays.copyOfRange(pub, 1, 33));
            BigInteger y = new BigInteger(1, Arrays.copyOfRange(pub, 33, 65));
            AlgorithmParameters params = AlgorithmParameters.getInstance("EC");
            params.init(new ECGenParameterSpec("secp256r1"));
            ECParameterSpec spec = params.getParameterSpec(ECParameterSpec.class);
            PublicKey key = KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(new ECPoint(x, y), spec));

            Signature s = Signature.getInstance("SHA256withECDSAinP1363Format");
            s.initVerify(key);
            s.update(payload.getBytes(StandardCharsets.UTF_8));
            return s.verify(sig);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            return false;   // malformed key/signature or point not on curve => treat as invalid
        }
    }

    public static byte[] fromHex(String s) {
        if (s == null || s.length() % 2 != 0) throw new IllegalArgumentException("bad hex");
        byte[] out = new byte[s.length() / 2];
        for (int i = 0; i < out.length; i++) {
            int hi = Character.digit(s.charAt(2 * i), 16), lo = Character.digit(s.charAt(2 * i + 1), 16);
            if (hi < 0 || lo < 0) throw new IllegalArgumentException("bad hex");
            out[i] = (byte) ((hi << 4) | lo);
        }
        return out;
    }

    public static String toHex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
