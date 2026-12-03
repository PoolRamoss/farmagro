package com.farmagro.service.impl;

import com.farmagro.util.AppConstants;

import com.farmagro.dto.ProductDTO;
import com.farmagro.util.PdfConstants;
import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.*;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.awt.Color;
import java.util.List;
import java.util.Locale;

@Service
public class ProductPdfServiceImpl implements com.farmagro.service.ProductPdfService {

    private static final String LICENSE_REQUIRED_LABEL = "✔ Sí";
    private static final String LICENSE_NOT_REQUIRED_LABEL = "No";
    private static final String CATEGORY_SEPARATOR = ", ";
    private static final String CURRENCY_PREFIX = "S/ ";
    private static final String TOXICITY_CLASS_PREFIX = "Clase ";

    private static final MasterCatalogPdfSupport.ReportStyle PRODUCT_REPORT_STYLE =
            new MasterCatalogPdfSupport.ReportStyle(
                    new PdfDocumentSupport.PageMargins(
                            PdfConstants.PRODUCT_REPORT_MARGIN_LEFT, PdfConstants.PRODUCT_REPORT_MARGIN_RIGHT,
                            PdfConstants.PRODUCT_REPORT_MARGIN_TOP, PdfConstants.PRODUCT_REPORT_MARGIN_BOTTOM),
                    new MasterCatalogPdfSupport.HeadingStyle(PdfConstants.PRODUCT_REPORT_TITLE_FONT_SIZE,
                            PdfConstants.PRODUCT_REPORT_SUBTITLE_FONT_SIZE, PdfConstants.PRODUCT_SUBTITLE_SPACING),
                    new MasterCatalogPdfSupport.TableStyle(PdfConstants.PRODUCT_REPORT_TABLE_HEADER_FONT_SIZE,
                            PdfConstants.PRODUCT_HEADER_CELL_PADDING),
                    new MasterCatalogPdfSupport.FooterStyle(
                            "FarmaGro S4 Commercial and Logistics Management System — Products Module",
                            PdfConstants.PRODUCT_REPORT_FOOTER_FONT_SIZE));

    private static final Color TOX_RED      = new Color(214, 40, 40);
    private static final Color TOX_ORANGE   = new Color(244, 162, 97);
    private static final Color TOX_YELLOW   = new Color(233, 196, 106);
    private static final Color TOX_GREEN    = new Color(82, 183, 136);

    private static final float COLUMN_WIDTH_ID = 1.8f;
    private static final float COLUMN_WIDTH_NAME = 4.5f;
    private static final float COLUMN_WIDTH_BRAND = 2.8f;
    private static final float COLUMN_WIDTH_REGISTRY = 3.2f;
    private static final float COLUMN_WIDTH_INGREDIENT = 2.8f;
    private static final float COLUMN_WIDTH_TOXICITY = 1.5f;
    private static final float COLUMN_WIDTH_LICENSE = 1.8f;
    private static final float COLUMN_WIDTH_CATEGORIES = 3.0f;
    private static final float COLUMN_WIDTH_PRICE = 1.8f;
    private static final float COLUMN_WIDTH_STATUS = 1.8f;
    private static final MasterCatalogPdfSupport.TableLayout TABLE_LAYOUT = new MasterCatalogPdfSupport.TableLayout(
            new float[]{
                    COLUMN_WIDTH_ID,
                    COLUMN_WIDTH_NAME,
                    COLUMN_WIDTH_BRAND,
                    COLUMN_WIDTH_REGISTRY,
                    COLUMN_WIDTH_INGREDIENT,
                    COLUMN_WIDTH_TOXICITY,
                    COLUMN_WIDTH_LICENSE,
                    COLUMN_WIDTH_CATEGORIES,
                    COLUMN_WIDTH_PRICE,
                    COLUMN_WIDTH_STATUS
            },
            new String[]{
                    "ID", "Nombre", "Marca", "Reg. Sanitario",
                    "Principio Activo", "Toxicidad", "Licencia",
                    "Categorías", "Precio", RecordStatusColumns.HEADER
            });

    @Override
    public Mono<byte[]> exportToPdf(List<ProductDTO> products) {
        return BlockingExportSupport.onBoundedElastic(() -> generatePdf(products));
    }

    private byte[] generatePdf(List<ProductDTO> products) throws Exception {
        ProductRowStyles styles = productRowStyles();
        return MasterCatalogPdfSupport.generate(
                new MasterCatalogPdfSupport.ReportSpec(
                        "🌱 FARMAGRO S.A.C. - AGROCHEMICAL PRODUCTS MASTER CATALOG",
                        (generatedAt, count) -> "Official product catalog | Issued on: " + generatedAt
                                + " | Total records: " + count,
                        products.size(), TABLE_LAYOUT, PRODUCT_REPORT_STYLE),
                this::addToxicityLegend,
                (table, rowIndex) -> addProductRow(
                        MasterCatalogPdfSupport.catalogRow(table, rowIndex), products.get(rowIndex), styles));
    }

    private void addToxicityLegend(Document document) throws DocumentException {
        Font legendFont = FontFactory.getFont(
                FontFactory.HELVETICA_OBLIQUE, PdfConstants.PRODUCT_LEGEND_FONT_SIZE, Color.DARK_GRAY);
        Paragraph legend = new Paragraph(
                "Niveles de toxicidad OMS:  Clase I = Extremadamente tóxico  |  " +
                "Clase II = Altamente tóxico  |  Clase III = Moderadamente tóxico  |  " +
                "Clase IV = Ligeramente tóxico", legendFont);
        legend.setSpacingAfter(PdfConstants.PRODUCT_LEGEND_SPACING);
        document.add(legend);
    }

    private ProductRowStyles productRowStyles() {
        return new ProductRowStyles(
                FontFactory.getFont(FontFactory.HELVETICA, PdfConstants.PRODUCT_REPORT_ROW_FONT_SIZE, Color.BLACK),
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, PdfConstants.PRODUCT_REPORT_ROW_FONT_SIZE, Color.BLACK),
                FontFactory.getFont(FontFactory.HELVETICA, PdfConstants.PRODUCT_REPORT_SMALL_FONT_SIZE, Color.DARK_GRAY));
    }

    private void addProductRow(MasterCatalogPdfSupport.CatalogRow row, ProductDTO product, ProductRowStyles styles) {
        ProductRowValues productRow = productRowValues(product);
        MasterCatalogPdfSupport.addCell(row, productRow.identity().id(), styles.bold(), Element.ALIGN_CENTER);
        MasterCatalogPdfSupport.addCell(row, productRow.identity().name(), styles.bold(), Element.ALIGN_LEFT);
        MasterCatalogPdfSupport.addCell(row, productRow.identity().brand(), styles.text(), Element.ALIGN_CENTER);
        MasterCatalogPdfSupport.addCell(row, productRow.details().sanitaryRegistration(), styles.small(), Element.ALIGN_CENTER);
        MasterCatalogPdfSupport.addCell(row, productRow.details().activeIngredient(), styles.small(), Element.ALIGN_LEFT);

        addToxicityCell(row.table(), product.getToxicityLevel());

        MasterCatalogPdfSupport.addCell(row, productRow.details().requiresLicense(), styles.text(), Element.ALIGN_CENTER);
        MasterCatalogPdfSupport.addCell(row, productRow.details().categories(), styles.small(), Element.ALIGN_LEFT);
        MasterCatalogPdfSupport.addCell(row, productRow.price(), styles.bold(), Element.ALIGN_RIGHT);
        MasterCatalogPdfSupport.addCell(row, RecordStatusColumns.label(product.getStatus()),
                styles.text(), Element.ALIGN_CENTER);
    }

    private ProductRowValues productRowValues(ProductDTO product) {
        return new ProductRowValues(
                new ProductIdentityCells(
                        valueOrDash(product.getId()),
                        valueOrDash(product.getName()),
                        valueOrDash(product.getBrand())),
                new ProductRowDetails(
                        valueOrDash(product.getSanitaryRegistration()),
                        valueOrDash(product.getActiveIngredient()),
                        Boolean.TRUE.equals(product.getRequiresLicense()) ? LICENSE_REQUIRED_LABEL : LICENSE_NOT_REQUIRED_LABEL,
                        product.getCategories() != null
                                ? String.join(CATEGORY_SEPARATOR, product.getCategories())
                                : AppConstants.MISSING_VALUE_PLACEHOLDER),
                product.getPrice() != null
                        ? CURRENCY_PREFIX + String.format(PdfConstants.PRODUCT_PRICE_FORMAT, product.getPrice())
                        : AppConstants.MISSING_VALUE_PLACEHOLDER);
    }

    private String valueOrDash(String cellText) {
        return MasterCatalogPdfSupport.valueOrDash(cellText);
    }

    private void addToxicityCell(PdfPTable table, String toxicityLevel) {
        String toxLabel = toxicityLevel != null
                ? TOXICITY_CLASS_PREFIX + toxicityLevel : AppConstants.MISSING_VALUE_PLACEHOLDER;
        Font toxFont = FontFactory.getFont(
                FontFactory.HELVETICA_BOLD, PdfConstants.PRODUCT_REPORT_ROW_FONT_SIZE, Color.WHITE);
        MasterCatalogPdfSupport.addCell(new MasterCatalogPdfSupport.CatalogRow(table, getToxColor(toxicityLevel)),
                toxLabel, toxFont, Element.ALIGN_CENTER);
    }


    private Color getToxColor(String level) {
        if (level == null) return Color.GRAY;
        return switch (level.toUpperCase(Locale.ROOT)) {
            case AppConstants.TOXICITY_CLASS_EXTREMELY_TOXIC -> TOX_RED;
            case AppConstants.TOXICITY_CLASS_HIGHLY_TOXIC -> TOX_ORANGE;
            case AppConstants.TOXICITY_CLASS_MODERATELY_TOXIC -> TOX_YELLOW;
            default -> TOX_GREEN;
        };
    }

    private record ProductRowStyles(Font text, Font bold, Font small) { }

    private record ProductRowDetails(String sanitaryRegistration, String activeIngredient,
                                     String requiresLicense, String categories) { }

    private record ProductIdentityCells(String id, String name, String brand) { }

    private record ProductRowValues(ProductIdentityCells identity, ProductRowDetails details, String price) { }

}
