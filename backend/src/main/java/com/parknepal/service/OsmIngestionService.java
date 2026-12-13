package com.parknepal.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.parknepal.domain.ParkingLot;
import com.parknepal.repo.ParkingLotRepository;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;

/**
 * Loads parking features from OpenStreetMap through the Overpass API and upserts them by OSM id.
 * OSM data is licensed ODbL: keep the "(c) OpenStreetMap contributors" attribution in the apps.
 * The public Overpass server has fair-use limits: call this occasionally (per area), not per request.
 */
@Service
public class OsmIngestionService {
    private static final String OVERPASS_URL = "https://overpass-api.de/api/interpreter";
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();
    private final ObjectMapper mapper = new ObjectMapper();
    private final ParkingLotRepository lots;

    public OsmIngestionService(ParkingLotRepository lots) { this.lots = lots; }

    public int ingest(double lat, double lng, int radiusMeters) throws IOException, InterruptedException {
        String query = String.format(Locale.ROOT,
                "[out:json][timeout:25];(nwr[\"amenity\"=\"parking\"](around:%d,%.6f,%.6f);"
              + "nwr[\"shop\"=\"mall\"](around:%d,%.6f,%.6f););out center tags;",
                radiusMeters, lat, lng, radiusMeters, lat, lng);

        HttpRequest req = HttpRequest.newBuilder(URI.create(OVERPASS_URL))
                .timeout(Duration.ofSeconds(40))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("User-Agent", "ParkNepal-FYP/0.1 (student project)")
                .POST(HttpRequest.BodyPublishers.ofString("data=" + URLEncoder.encode(query, StandardCharsets.UTF_8)))
                .build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() != 200) throw new IOException("Overpass returned HTTP " + res.statusCode());

        int count = 0;
        for (JsonNode el : mapper.readTree(res.body()).path("elements")) {
            double elLat = el.has("lat") ? el.get("lat").asDouble() : el.path("center").path("lat").asDouble(Double.NaN);
            double elLng = el.has("lon") ? el.get("lon").asDouble() : el.path("center").path("lon").asDouble(Double.NaN);
            if (Double.isNaN(elLat) || Double.isNaN(elLng)) continue;

            JsonNode tags = el.path("tags");
            String osmId = el.path("type").asText() + "/" + el.path("id").asText();
            ParkingLot lot = lots.findByOsmId(osmId).orElseGet(ParkingLot::new);
            lot.setOsmId(osmId);
            lot.setName(tags.path("name").asText(tags.path("name:en").asText("Unnamed parking")));
            lot.setLat(elLat);
            lot.setLng(elLng);
            lot.setCategory("mall".equals(tags.path("shop").asText()) ? "MALL" : "PARKING");
            lot.setOsmFee(tags.has("fee") ? tags.get("fee").asText() : null);
            try { lot.setCapacity(tags.has("capacity") ? Integer.valueOf(tags.get("capacity").asText().trim()) : null); }
            catch (NumberFormatException ignored) { /* keep existing capacity if the tag is not a number */ }
            lots.save(lot);
            count++;
        }
        return count;
    }
}
