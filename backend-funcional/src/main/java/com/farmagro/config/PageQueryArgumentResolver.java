package com.farmagro.config;

import org.springframework.core.MethodParameter;
import org.springframework.util.MultiValueMap;
import org.springframework.util.NumberUtils;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.BindingContext;
import org.springframework.web.reactive.result.method.HandlerMethodArgumentResolver;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.ServerWebInputException;
import com.farmagro.dto.DefaultPageSize;
import com.farmagro.dto.PageQuery;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Mono;

final class PageQueryArgumentResolver implements HandlerMethodArgumentResolver {

    private static final String PAGE_PARAMETER = "page";
    private static final String SIZE_PARAMETER = "size";
    private static final String INVALID_PAGING_REASON = "Paging parameters must be whole numbers";

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return PageQuery.class.equals(parameter.getParameterType());
    }

    @Override
    public Mono<Object> resolveArgument(MethodParameter parameter, BindingContext bindingContext,
                                        ServerWebExchange exchange) {
        MultiValueMap<String, String> query = exchange.getRequest().getQueryParams();
        DefaultPageSize listDefault = parameter.getParameterAnnotation(DefaultPageSize.class);
        int defaultSize = listDefault != null ? listDefault.value() : AppConstants.DEFAULT_PAGE_SIZE;
        try {
            return Mono.just(new PageQuery(readNumber(query, PAGE_PARAMETER, AppConstants.DEFAULT_PAGE),
                    readNumber(query, SIZE_PARAMETER, defaultSize)));
        } catch (IllegalArgumentException invalidNumber) {
            // Answered like any malformed request parameter: 400 with the generic invalid-input message.
            return Mono.error(new ServerWebInputException(INVALID_PAGING_REASON, parameter, invalidNumber));
        }
    }

    // An absent or empty value takes the default; any other value must parse as a whole number.
    private int readNumber(MultiValueMap<String, String> query, String name, int defaultValue) {
        String value = query.getFirst(name);
        return StringUtils.hasLength(value) ? NumberUtils.parseNumber(value, Integer.class) : defaultValue;
    }
}
