package com.farmagro.service.impl;

import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.dto.ProductDTO;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ProductPdfLayoutTest {

    private static final Duration TIMEOUT = Duration.ofSeconds(10);
    private static final int FIRST_PAGE = 1;
    private static final String TIMESTAMP_PATTERN = "\\d{2}/\\d{2}/\\d{4} \\d{2}:\\d{2}:\\d{2}";
    private static final String MASKED_TIMESTAMP = "<timestamp>";
    private static final String DIGEST_ALGORITHM = "SHA-256";
    private static final List<String> EXPECTED_LINES = List.of(
            "FARMAGRO S.A.C. - AGROCHEMICAL PRODUCTS MASTER CATALOG",
            "Official product catalog | Issued on: <timestamp> | Total records: 2",
            "Niveles de toxicidad OMS:  Clase I = Extremadamente tóxico  |  Clase II = Altamente tóxico  |  "
                    + "Clase III = Moderadamente tóxico  |  Clase IV = Ligeramente tóxico",
            "FarmaGro S4 Commercial and Logistics Management System — Products Module",
            "ID Nombre Marca Reg. SanitarioPrincipio Activo",
            "Toxicid",
            "ad",
            "Licencia Categorías Precio Estado",
            "PRD001 Fertilizante AndinoAgroSurRS-2024-001Glifosato 480 g/LClase II SíHerbicidas, CampoS/ 125.50Activo",
            "PRD002 Abono Verde----No--Inactivo");
    // Digest of the page drawing with the timestamp masked: pins fonts, sizes, colours and positions.
    private static final String EXPECTED_DRAWING_DIGEST =
            "486797058342af0d9f345f4b77790978790401838b91ee6cb2a906b86568e375";

    @Test
    @DisplayName("Product PDF keeps its title, legend, headers, rows and footer")
    void productPdfShouldKeepItsText() throws IOException {
        try (PdfReader reader = new PdfReader(report())) {
            String text = masked(new PdfTextExtractor(reader).getTextFromPage(FIRST_PAGE));
            assertEquals(EXPECTED_LINES, text.lines().map(String::strip).filter(line -> !line.isEmpty()).toList());
        }
    }

    @Test
    @DisplayName("Product PDF keeps its fonts, sizes, colours and positions")
    void productPdfShouldKeepItsDrawing() throws IOException {
        try (PdfReader reader = new PdfReader(report())) {
            String drawing = masked(new String(reader.getPageContent(FIRST_PAGE), StandardCharsets.ISO_8859_1));
            assertEquals(EXPECTED_DRAWING_DIGEST, sha256(drawing.getBytes(StandardCharsets.ISO_8859_1)));
        }
    }

    // The price uses the default locale: fix it so the report reads the same on every machine.
    private byte[] report() {
        Locale previous = Locale.getDefault();
        Locale.setDefault(Locale.US);
        try {
            return new ProductPdfServiceImpl().exportToPdf(List.of(fullProduct(), sparseProduct())).block(TIMEOUT);
        } finally {
            Locale.setDefault(previous);
        }
    }

    private ProductDTO fullProduct() {
        return ProductDTO.builder().id("PRD001").name("Fertilizante Andino").brand("AgroSur")
                .sanitaryRegistration("RS-2024-001").activeIngredient("Glifosato 480 g/L")
                .toxicityLevel("II").requiresLicense(true).categories(List.of("Herbicidas", "Campo"))
                .price(125.5).status(Boolean.TRUE).build();
    }

    private ProductDTO sparseProduct() {
        return ProductDTO.builder().id("PRD002").name("Abono Verde").status(Boolean.FALSE).build();
    }

    private String masked(String text) {
        return text.replaceAll(TIMESTAMP_PATTERN, MASKED_TIMESTAMP);
    }

    private String sha256(byte[] data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance(DIGEST_ALGORITHM).digest(data));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
