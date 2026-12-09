package com.lankacapital.server.controllers;

import com.lankacapital.server.dtos.*;
import com.lankacapital.server.dtos.AdminDto.AdminDailyCollectionOfficerDto;
import com.lankacapital.server.dtos.AdminDto.AdminDailyCollectionResponseDto;
import com.lankacapital.server.dtos.AdminDto.DailyCollectionRequestDto;
import com.lankacapital.server.dtos.AdminDto.ReportsDtos.*;
import com.lankacapital.server.dtos.Common.PageResponse;
import com.lankacapital.server.entities.Employee;

import com.lankacapital.server.entities.SalaryMetaData;
import com.lankacapital.server.enums.LoanStatus;
import com.lankacapital.server.exceptions.ResourceNotFoundException;
import com.lankacapital.server.mappers.LoanMapper;
import com.lankacapital.server.services.*;
import com.lankacapital.server.services.ReportsService.*;
import com.lankacapital.server.services.impl.DatabaseBackupExportService;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

@Slf4j
@CrossOrigin(origins = "*")
@RestController
@RequestMapping(path = "/api/v1/admin")
@AllArgsConstructor

public class AdminController {

    private final RoleService roleService;

    private final EmployeeService employeeService;
    private final LoanService loanService;
    private final AdministrativeExpenseService administrativeExpenseService;
    private final FinancialStatementService financialStatementService;
    private final FinancialReportExportService financialReportExportService;
    private final AssetsRegistryService assetsRegistryService;
    private final DailyCollectionService dailyCollectionService;
    private final CustomerService customerService;
    private final DashboardService dashboardService;
    private final SalaryMetaDataService salaryMetaDataService;
    private final AdministrativeExpenseCategoryService administrativeExpenseCategoryService;
    private final TrialBalanceDataService trialBalanceDataService;
    private final EquityChangeService equityChangeService;
    private final SalaryService salaryService;
    private final CashFlowDataService cashFlowDataService;
    private final FinancialNoteDataService financialNoteDataService;
    private final NoteSharesDataService noteSharesDataService;
    private final IncomeTaxDataService incomeTaxDataService;
    private final com.lankacapital.server.services.impl.AdminMenuPermissionService adminMenuPermissionService;
    private final DatabaseBackupExportService databaseBackupExportService;

    @GetMapping("/menu-permissions")
    public ResponseEntity<AdminMenuAccessDto> getMenuPermissions(Authentication authentication) {
        return ResponseEntity.ok(adminMenuPermissionService.getCurrentAccess(authentication.getName()));
    }

    @PutMapping("/employees/{id}/menu-permissions")
    public ResponseEntity<List<String>> updateMenuPermissions(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody List<String> permissions
    ) {
        return ResponseEntity.ok(adminMenuPermissionService.updatePermissions(
                authentication.getName(), id, permissions));
    }

    @GetMapping(path = "/role")
    public ResponseEntity<?> getAllRoles(){
        return new ResponseEntity<>(roleService.getAllRoles(), HttpStatus.OK);
    }

    @GetMapping("/salary")
    public ResponseEntity<?> fetchSalaryDetails(
            Authentication authentication,
            @RequestParam String yearMonth
    ){
        if(authentication.getName() == null){
            throw new ResourceNotFoundException("Invalid token");
        }

        return new ResponseEntity<>(salaryService.fetchSalaryDetails(yearMonth),HttpStatus.OK);
    }

    @PutMapping("/salary")
    public ResponseEntity<?> approveSalaryDetails(
            Authentication authentication,
            @RequestParam String yearMonth) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            throw new ResourceNotFoundException("Invalid token");
        }
        System.out.println("yearMonth : " + yearMonth);
        return new ResponseEntity<>(
                salaryService.approveSalaryDetails(yearMonth, authentication.getName()),
                HttpStatus.OK
        );
    }

    @GetMapping(path = "/salary-meta-data")
    public ResponseEntity<?> getSalaryMetaData(Authentication authentication){
        if(authentication.getName() == null){
            throw new ResourceNotFoundException("Invalid token");
        }
        return new ResponseEntity<>(salaryMetaDataService.getAllSalaryMetaData(), HttpStatus.OK);
    }

    @PutMapping(path = "/salary-meta-data")
    public ResponseEntity<?> updateSalaryMetaData(
            Authentication authentication,
            @RequestBody List<SalaryMetaData> metaDataList){
        if(authentication.getName() == null){
            throw new ResourceNotFoundException("Invalid token");
        }
        return new ResponseEntity<>(salaryMetaDataService.updateAllSalaryMetaData(metaDataList), HttpStatus.OK);
    }

    @PostMapping(path = "/employee")
    public ResponseEntity<?> addNewEmployee(Authentication authentication,
                                            @RequestBody EmployeeAddDto dto){
        Employee newEmployee = employeeService.addNewEmployee(authentication.getName(), dto);
        return new ResponseEntity<>(newEmployee, HttpStatus.CREATED);
    }

    @GetMapping("/employees")
    public ResponseEntity<?> getAllEmployees(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                employeeService.getAllEmployees(authentication.getName(), page, size, search)
        );
    }

    @PutMapping("/employees/{id}")
    public ResponseEntity<?> updateEmployee(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody EmployeeResponseDto dto
    ) {
        System.out.println("Employee : " + dto);

        return ResponseEntity.ok(
                employeeService.updateEmployee(authentication.getName(),id, dto)
        );
    }

    @PutMapping("/employees/{id}/reset-password")
    public ResponseEntity<?> resetEmployeePassword(
            Authentication authentication,
            @PathVariable Long id
    ) {
        employeeService.resetEmployeePassword(authentication.getName(), id);
        return ResponseEntity.ok("Employee password reset successfully");
    }

    @PostMapping("/employees/delete/{id}")
    public ResponseEntity<?> deleteEmployee(
            Authentication authentication,
            @PathVariable Long id
    ) {
        employeeService.deleteEmployee(id);

        return ResponseEntity.ok("Employee deleted successfully");
    }

    @GetMapping("/employees/deleted")
    public ResponseEntity<List<EmployeeResponseDto>> getDeletedEmployees() {
        return ResponseEntity.ok(employeeService.getDeletedEmployees());
    }

    @PutMapping("/employees/{id}/restore")
    public ResponseEntity<EmployeeResponseDto> restoreDeletedEmployee(@PathVariable Long id) {
        return ResponseEntity.ok(employeeService.restoreDeletedEmployee(id));
    }

    @GetMapping("/loans")
    public ResponseEntity<?> getAllLoans(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) LoanStatus status,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                loanService.getAllLoans(authentication.getName(), page, size, search, status)
        );
    }

    @PostMapping("/loans")
    public ResponseEntity<?> addLoan(
            @RequestBody LoanCreateDto dto,
            Authentication authentication
    ) {
        return new ResponseEntity<>(
                LoanMapper.mapToLoanResponseDto(loanService.addLoan(dto, authentication.getName())),
                HttpStatus.CREATED
        );
    }

    @PutMapping("/loans/{fileNumber}")
    public ResponseEntity<?> updateLoan(
            @PathVariable String fileNumber,
            @RequestBody LoanUpdateDto loanUpdateDto,
            Authentication authentication)
    {
        return new ResponseEntity<>(loanService.updateLoan(authentication.getName(),loanUpdateDto,fileNumber), HttpStatus.OK);
    }

    //admin interest management
    //administrative expense
    @GetMapping("/administrative-expenses")
    public ResponseEntity<PageResponse<AdministrativeExpenseResponseDto>> getAllAdministrativeExpense(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(required = false) String requester,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(administrativeExpenseService.getAllAdministrativeExpense(page, requester, date));
    }

    @PostMapping("/administrative-expenses")
    public ResponseEntity<?> addAdministrativeExpense(
            Authentication authentication,
            @RequestBody AdministrativeExpenseDto administrativeExpenseDto
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(
                administrativeExpenseService.addAdministrativeExpenseByAdmin(
                        administrativeExpenseDto,
                        authentication.getName()
                ),
                HttpStatus.CREATED
        );
    }

    @PutMapping(path = "/administrative-expenses/{id}")
    public ResponseEntity<?> updateAdministrativeExpense(
            Authentication authentication,
            @RequestBody AdministrativeExpenseDto administrativeExpenseDto,
            @PathVariable Long id
    ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(administrativeExpenseService.updateAdministrativeExpense(authentication.getName(),id,administrativeExpenseDto), HttpStatus.OK);
    }

    @DeleteMapping("/administrative-expenses/{id}")
    public ResponseEntity<Void> deleteApprovedAdministrativeExpense(
            Authentication authentication,
            @PathVariable Long id
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        administrativeExpenseService.deleteApprovedAdministrativeExpense(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/administrative-expenses/approve/{id}")
    public ResponseEntity<?>approveAdministrativeExpense(
            @PathVariable Long id,
            Authentication authentication
    ){
        return ResponseEntity.ok(
                administrativeExpenseService.approveAdministrativeExpense(id,authentication.getName())
        );

    }

    @PutMapping("/administrative-expenses/reject/{id}")
    public ResponseEntity<?>rejectAdministrativeExpense(
            @PathVariable Long id,
            Authentication authentication
            ){
        return ResponseEntity.ok(
                administrativeExpenseService.rejectAdministrativeExpense(id,authentication.getName())
        );
    }

    @PutMapping("/administrative-expenses/undo/{id}/{adminUsername}")
    public AdministrativeExpenseResponseDto undo(@PathVariable Long id,
                                     @PathVariable String adminUsername) {
        return administrativeExpenseService.undoStatus(id, adminUsername);
    }

    // ================= CUSTOMER MANAGEMENT =================

//    @GetMapping("/customers")
//    public ResponseEntity<List<CustomerResponseDto>> getAllCustomers() {
//        return ResponseEntity.ok(customerService.getAllActiveCustomers());
//    }

    @GetMapping("/customers")
    public ResponseEntity<PageResponse<CustomerResponseDto>> getAllCustomers(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(customerService.getAllActiveCustomers(page, size, search));
    }

    @GetMapping("/customers/{nic}")
    public ResponseEntity<?> getCustomer(@PathVariable String nic) {

        return ResponseEntity.ok(
                customerService.getActiveCustomerById(nic)
        );
    }

    @DeleteMapping("/customers/{nic}")
    public ResponseEntity<?> deleteCustomer(@PathVariable String nic) {

        customerService.deleteCustomer(nic);

        return ResponseEntity.ok("Customer deleted successfully");
    }

    @PostMapping("/customers")
    public ResponseEntity<?> createCustomer(
            @RequestBody CustomerRegisterDto dto,
            Authentication authentication
    ) {

        return new ResponseEntity<>(
                customerService.registerCustomer(dto, authentication.getName()),
                HttpStatus.CREATED
        );
    }

    @PutMapping("/customers/{nic}")
    public ResponseEntity<?> updateCustomer(
            @PathVariable String nic,
            @RequestBody CustomerRegisterDto dto
    ) {

        return ResponseEntity.ok(
                customerService.updateCustomerById(nic, dto)
        );
    }

    @GetMapping("/financial-dashboard/summary")
    public ResponseEntity<FinancialDashboardDto> getFinancialDashboard() {
        return ResponseEntity.ok(
                dashboardService.getFinancialDashboard()
        );
    }

    @GetMapping(path = "/employees/profile")
    public ResponseEntity<?> getProfileDetails(Authentication authentication){
        return new ResponseEntity<>(employeeService.getEmployeeDetailByUsername(authentication.getName()), HttpStatus.OK);
    }

    @PutMapping(path = "/employees/profile/password")
    public ResponseEntity<?> changeProfilePassword(Authentication authentication, @RequestBody PasswordRequestDto passwordRequestDto){
        return new ResponseEntity<>(employeeService.updatePasswordByUsername(authentication.getName(), passwordRequestDto), HttpStatus.OK);
    }

    @PutMapping(path = "/employees/profile")
    public ResponseEntity<?> updateProfileInfo(Authentication authentication, @RequestBody EmployeeResponseDto dto){
        return new ResponseEntity<>(employeeService.updateEmployeeInfo(authentication.getName(),dto), HttpStatus.OK);
    }

    @GetMapping(path = "/dailyCollections")
    public ResponseEntity<List<AdminDailyCollectionOfficerDto>> getDailyCollection(
            Authentication authentication,
            @RequestParam String startDate,
            @RequestParam String endDate,
            @RequestParam(defaultValue = "10") int size
    )
    {
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }

        DailyCollectionRequestDto dto = new DailyCollectionRequestDto();
        dto.setStartDate(startDate);
        dto.setEndDate(endDate);

        return new ResponseEntity<>(
                dailyCollectionService.getDailyCollections(dto, size),
                HttpStatus.OK
        );
    }

    @GetMapping(path = "/dailyCollections/officers/{officerId}")
    public ResponseEntity<PageResponse<AdminDailyCollectionResponseDto>> getDailyCollectionsByOfficer(
            Authentication authentication,
            @PathVariable Long officerId,
            @RequestParam String startDate,
            @RequestParam String endDate,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }

        DailyCollectionRequestDto dto = new DailyCollectionRequestDto();
        dto.setStartDate(startDate);
        dto.setEndDate(endDate);

        return ResponseEntity.ok(
                dailyCollectionService.getDailyCollectionsByOfficer(dto, officerId, page, size)
        );
    }

    @GetMapping(path = "/dailyCollections/today-total")
    public ResponseEntity<?> getTodayCollectionTotal(Authentication authentication) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }

        return ResponseEntity.ok(dailyCollectionService.getTodayCollection());
    }

    @GetMapping(path = "/administrative-expense-categories")
    public ResponseEntity<?> getAllAdministrativeExpenseCategories(Authentication authentication){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(administrativeExpenseCategoryService.getAllCategories(), HttpStatus.OK);
    }

    @PostMapping(path = "/administrative-expense-categories")
    public ResponseEntity<?> createNewCategory(Authentication authentication, @RequestParam String newCategory){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        
        return new ResponseEntity<>(administrativeExpenseCategoryService.createNewCategory(newCategory, authentication.getName()), HttpStatus.OK);
    }

    @DeleteMapping(path = "/administrative-expense-categories/{categoryId}")
    public ResponseEntity<Void> deleteAdministrativeExpenseCategory(
            Authentication authentication,
            @PathVariable Integer categoryId
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        administrativeExpenseCategoryService.deleteCategory(categoryId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping(path = "/loan-summary")
    public ResponseEntity<?> fetchLoanSummary(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            Authentication authentication
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }

        return new ResponseEntity<>(loanService.fetchLoanSummary(page, size, search), HttpStatus.OK);
    }

    @GetMapping(path = "/loan-summary/{loanId}/payments")
    public ResponseEntity<?> fetchLoanPayments(
            @PathVariable Long loanId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "15") int size,
            Authentication authentication
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }

        return new ResponseEntity<>(loanService.fetchLoanPayments(loanId, page, size), HttpStatus.OK);
    }

    @GetMapping(path = "/assets")
    public ResponseEntity<?> getFromAssetsRegistry(Authentication authentication){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return ResponseEntity.ok(assetsRegistryService.getAllAssets());
    }

    @PostMapping(path = "/assets")
    public ResponseEntity<?> addToAssetsRegistry(
            Authentication authentication,
            @RequestBody AssetsDto assetsDto
    ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(assetsRegistryService.addAssetToRegistry(assetsDto), HttpStatus.CREATED);
    }

    @PutMapping(path = "/assets/{id}")
    public ResponseEntity<?> updateAssetInRegistry(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody AssetsDto assetsDto
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        return ResponseEntity.ok(assetsRegistryService.updateAsset(id, assetsDto));
    }

    @DeleteMapping(path = "/assets/{id}")
    public ResponseEntity<Void> deleteAssetFromRegistry(
            Authentication authentication,
            @PathVariable Long id
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        assetsRegistryService.deleteAsset(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(path = "/trialBalance")
    public ResponseEntity<?> addToTrialBalance(
            Authentication authentication,
            @RequestBody List<TrialBalanceDataDto> trialBalanceDataDto
    ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(trialBalanceDataService.addToTrialBalance(trialBalanceDataDto), HttpStatus.CREATED);
    }

    @GetMapping(path = "/trialBalance")
    public ResponseEntity<?> fetchTrialBalances(
            @RequestParam LocalDate startDate,
            @RequestParam LocalDate endDate,
            Authentication authentication
    ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(trialBalanceDataService.fetchTrialBalances(startDate,endDate), HttpStatus.CREATED);
    }

    @PostMapping(path = "/equityChange")
    public ResponseEntity<?> addToEquityChange(
            Authentication authentication,
            @RequestBody List<EquityChangeDto> equityChangeDtos
    ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(equityChangeService.addEquityChange(equityChangeDtos), HttpStatus.CREATED);
    }

    @GetMapping(path = "/equityChange")
    public ResponseEntity<?> fetchEquityChanges(
            @RequestParam LocalDate startDate,
            @RequestParam LocalDate endDate,
            Authentication authentication
    ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(equityChangeService.fetchEquityChange(startDate,endDate), HttpStatus.CREATED);
    }

    @PostMapping(path = "/cashFlow")
    public ResponseEntity<?> addToCashFlow(
            Authentication authentication,
            @RequestBody CashFlowDataDto dto
            ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(cashFlowDataService.addCashFlow(dto), HttpStatus.CREATED);
    }

    @GetMapping(path = "/cashFlow")
    public ResponseEntity<?> fetchCashFlowData(
            @RequestParam LocalDate startDate,
            @RequestParam LocalDate endDate,
            Authentication authentication
    ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(cashFlowDataService.fetchCashFlow(startDate,endDate), HttpStatus.CREATED);
    }

    @PostMapping(path = "/financialNotes")
    public ResponseEntity<?> addToFinancialNotes(
            Authentication authentication,
            @RequestBody List<FinancialNoteDataDto> dto
    ){
        if(authentication == null || authentication.getName().isEmpty()){
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(financialNoteDataService.addFinancialNoteData(dto), HttpStatus.CREATED);
    }

    @PostMapping(path = "/shares")
    public ResponseEntity<?> addToNoteShares(Authentication authentication,
                                             @RequestBody NoteSharesDataDto dto) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(
                noteSharesDataService.addNoteSharesData(dto),
                HttpStatus.CREATED
        );
    }

    @GetMapping(path = "/shares")
    public ResponseEntity<?> getNoteShares(Authentication authentication,
                                           @RequestParam("financialDate")
                                           @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
                                           LocalDate financialDate) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }

        return ResponseEntity.ok(noteSharesDataService.getNoteSharesData(financialDate));
    }

    @PostMapping(path = "/incomeTax")
    public ResponseEntity<?> addToIncomeTax(
            Authentication authentication,
            @RequestBody IncomeTaxDataDto dto
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        return new ResponseEntity<>(
                incomeTaxDataService.addNoteIncomeTax(dto),
                HttpStatus.CREATED
        );
    }

    @GetMapping(path = "/incomeTax")
    public ResponseEntity<?> getIncomeTax(
            Authentication authentication,
            @RequestParam("financialDate")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate financialDate
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        return ResponseEntity.ok(incomeTaxDataService.getIncomeTaxByFinancialDate(financialDate));
    }


    //reports
    @GetMapping("/reports")
    public ResponseEntity<?> generateReport(
            @RequestParam String reportType,
            @RequestParam String startDate,
            @RequestParam String endDate,
            Authentication authentication
    ) {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        var data = financialStatementService.generateReports(reportType, startDate, endDate);
        if ("p11".equalsIgnoreCase(reportType)) {
            data.putAll(financialStatementService.generateReports("tb", startDate, endDate));
        } else if ("p09".equalsIgnoreCase(reportType)) {
            data.put("p09", java.util.Map.of());
            data.putAll(financialStatementService.generateReports("tb", startDate, endDate));
        } else if ("statement".equalsIgnoreCase(reportType)) {
            data.putIfAbsent("p09", java.util.Map.of());
        }
        return ResponseEntity.ok(data);
    }

    @GetMapping("/reports/export")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam String reportType,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            Authentication authentication
    ) throws java.io.IOException {
        if (authentication == null || authentication.getName().isEmpty()) {
            throw new ResourceNotFoundException("Token is invalid");
        }
        byte[] report = financialReportExportService.export(reportType, startDate, endDate);
        String filename = "Audited Accounts " + endDate.format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM")) + ".xlsx";
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(report);
    }

    @GetMapping("/database/export")
    public ResponseEntity<byte[]> exportDatabase(Authentication authentication)
            throws SQLException, IOException {
        if (authentication == null || authentication.getName() == null
                || authentication.getName().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        byte[] backup = databaseBackupExportService.exportDatabase();
        String filename = "LankaCapital-Database-Backup-" + LocalDate.now() + ".xlsx";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(backup);
    }
}
