package com.lankacapital.server.dtos.AdminDto;

import com.lankacapital.server.dtos.Common.PageResponse;
import lombok.Data;

@Data
public class AdminDailyCollectionOfficerDto {
    private Long officerId;
    private String firstName;
    private String lastName;
    private String email;
    private PageResponse<AdminDailyCollectionResponseDto> collections;
}
