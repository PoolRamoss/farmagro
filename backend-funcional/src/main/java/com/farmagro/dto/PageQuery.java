package com.farmagro.dto;

import org.springdoc.core.annotations.ParameterObject;

// Page and size of a list request, read from ?page=&size= by the paging argument resolver.
@ParameterObject
public record PageQuery(int page, int size) {
}
