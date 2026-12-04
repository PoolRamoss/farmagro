package com.farmagro.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.http.codec.ServerCodecConfigurer;
import org.springframework.http.codec.multipart.DefaultPartHttpMessageReader;
import org.springframework.http.codec.multipart.MultipartHttpMessageReader;
import org.springframework.web.reactive.config.ResourceHandlerRegistry;
import org.springframework.web.reactive.config.WebFluxConfigurer;

import java.nio.file.Path;
import java.time.Duration;

// Serves the uploaded pictures at /uploads/** and caps how much one uploaded part may write to disk.
@Configuration
public class UploadsWebConfig implements WebFluxConfigurer {

    // Same ceiling as the web proxy; the image rules (2 MB) are checked by the service once the file is stored.
    private static final long MAX_PART_BYTES = 10L * 1024 * 1024;

    private final Path uploadsDir;

    public UploadsWebConfig(@Value("${farmagro.uploads.dir:uploads}") String uploadsDir) {
        this.uploadsDir = Path.of(uploadsDir).toAbsolutePath().normalize();
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(uploadsDir.toUri().toString())
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic());
    }

    @Override
    public void configureHttpMessageCodecs(ServerCodecConfigurer configurer) {
        DefaultPartHttpMessageReader partReader = new DefaultPartHttpMessageReader();
        partReader.setMaxDiskUsagePerPart(MAX_PART_BYTES);
        configurer.defaultCodecs().multipartReader(new MultipartHttpMessageReader(partReader));
    }
}
