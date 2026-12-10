package com.lankacapital.server.services;

import com.lankacapital.server.dtos.*;

import com.lankacapital.server.dtos.AdminDto.AdminDailyCollectionResponseDto;
import com.lankacapital.server.dtos.AdminDto.AdminDailyCollectionOfficerDto;
import com.lankacapital.server.dtos.AdminDto.DailyCollectionRequestDto;
import com.lankacapital.server.dtos.Common.PageResponse;
import com.lankacapital.server.dtos.DailyCollectionResponseDto;
import com.lankacapital.server.entities.DailyCollection;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface DailyCollectionService {
    PageResponse<DailyCollectionResponseDto> getLoanCollectionDetailsByFileNumber(
            String fileNumber,
            int page,
            int size
    );

    // Revenue Tracking methods
    BigDecimal getTodayCollection();

    BigDecimal getWeeklyCollection();

    List<DailyCollectionDto> getAllCollections();

    List<AdminDailyCollectionOfficerDto> getDailyCollections(
            DailyCollectionRequestDto dailyCollectionRequestDto,
            int size
    );
    PageResponse<AdminDailyCollectionResponseDto> getDailyCollectionsByOfficer(
            DailyCollectionRequestDto dailyCollectionRequestDto,
            Long officerId,
            int page,
            int size
    );
    String syncDailyCollection(String username, CollectionSyncDto collectionSyncDto);
    DailyCollection addDailyCollection(String username, CollectionRequestDto collectionDto);
    List<CollectionResDto> manageCollections(String username, List<CollectionReqDto> collectionReqDto);
    List<LoanStatusDto> getLoanStatus(String username, LoanAsyncDto fileNumbers);
}
