import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Auth } from '../../core/services/auth';
import { Department } from '../../shared/interfaces/department.interface';
import { Employee } from '../../shared/interfaces/employee.interface';
import { LeaveApproval } from '../../shared/interfaces/leave-approval.interface';
import { LeaveBalance } from '../../shared/interfaces/leave-balance.interface';
import { LeaveRequest } from '../../shared/interfaces/leave-request.interface';
import { LeaveType } from '../../shared/interfaces/leave-type.interface';
import { InMemoryData } from '../../store/in-memory-data';

export interface SubmitLeaveDto {
  leaveTypeId: string;
  fromDate: string;
  toDate: string;
  workingDays: number;
  reason: string;
  employeeId?: string;
}

export interface BalanceSummary {
  totalAllocated: number;
  carryForward: number;
  used: number;
  remaining: number;
}

@Injectable({
  providedIn: 'root',
})
export class LeaveRequestService {
  private readonly dataService = inject(InMemoryData);
  readonly auth = inject(Auth);

  private readonly _requests = toSignal(this.dataService.leaveRequests$, {
    initialValue: [] as LeaveRequest[],
  });

  getLeaveTypes(): LeaveType[] {
    return this.dataService.leaveTypes.filter((lt) => lt.isActive);
  }

  getLeaveTypeName(leaveTypeId: string): string {
    return this.dataService.leaveTypes.find((lt) => lt.id === leaveTypeId)?.name ?? 'Unknown';
  }

  getBalanceForType(leaveTypeId: string, employeeId?: string): LeaveBalance | undefined {
    const empId = employeeId ?? this.auth.user()?.employeeId;
    if (!empId) return undefined;
    const year = new Date().getFullYear();
    return this.dataService.leaveBalances.find(
      (b) => b.employeeId === empId && b.leaveTypeId === leaveTypeId && b.year === year,
    );
  }

  getBalanceSummary(leaveTypeId: string, employeeId?: string): BalanceSummary | null {
    const empId = employeeId ?? this.auth.user()?.employeeId;
    if (!empId) return null;
    const year = new Date().getFullYear();
    const balance = this.dataService.leaveBalances.find(
      (b) => b.employeeId === empId && b.leaveTypeId === leaveTypeId && b.year === year,
    );
    if (!balance) return null;
    const used = this._requests()
      .filter(
        (r) =>
          r.employeeId === empId &&
          r.leaveTypeId === leaveTypeId &&
          r.status === 'approved' &&
          new Date(r.fromDate).getFullYear() === year,
      )
      .reduce((sum, r) => sum + r.workingDays, 0);
    return {
      totalAllocated: balance.totalAllocated,
      carryForward: balance.carryForward,
      used,
      remaining: balance.totalAllocated + balance.carryForward - used,
    };
  }

  calculateWorkingDays(fromDate: string, toDate: string): number {
    const from = new Date(fromDate);
    const to = new Date(toDate);
    if (isNaN(from.getTime()) || isNaN(to.getTime()) || from > to) return 0;
    let count = 0;
    const current = new Date(from);
    while (current <= to) {
      const day = current.getDay();
      if (day !== 0 && day !== 6) count++;
      current.setDate(current.getDate() + 1);
    }
    return count;
  }

  getMyLeaves(filters?: { year?: number; status?: string; leaveTypeId?: string }): LeaveRequest[] {
    const empId = this.auth.user()?.employeeId;
    if (!empId) return [];
    let requests = this._requests().filter((r) => r.employeeId === empId);
    if (filters?.year) {
      requests = requests.filter((r) => new Date(r.fromDate).getFullYear() === filters.year);
    }
    if (filters?.status) {
      requests = requests.filter((r) => r.status === filters.status);
    }
    if (filters?.leaveTypeId) {
      requests = requests.filter((r) => r.leaveTypeId === filters.leaveTypeId);
    }
    return [...requests].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  getApprovalQueue(filters?: { employeeId?: string; departmentId?: string }): LeaveRequest[] {
    const user = this.auth.user();
    if (!user) return [];
    let requests: LeaveRequest[];
    if (this.auth.isHrAdmin()) {
      requests = this._requests().filter((r) => r.status === 'pending');
    } else if (this.auth.isManager()) {
      const directReportIds = this.dataService.employees
        .filter((e) => e.managerId === user.employeeId && e.isActive)
        .map((e) => e.id);
      requests = this._requests().filter(
        (r) => r.status === 'pending' && directReportIds.includes(r.employeeId),
      );
    } else {
      return [];
    }
    if (filters?.employeeId) {
      requests = requests.filter((r) => r.employeeId === filters.employeeId);
    }
    if (filters?.departmentId) {
      const empIdsInDept = this.dataService.employees
        .filter((e) => e.departmentId === filters.departmentId)
        .map((e) => e.id);
      requests = requests.filter((r) => empIdsInDept.includes(r.employeeId));
    }
    return [...requests].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  }

  getById(id: string): LeaveRequest | undefined {
    return this._requests().find((r) => r.id === id);
  }

  submit(dto: SubmitLeaveDto): LeaveRequest {
    const employeeId = dto.employeeId ?? this.auth.user()!.employeeId;
    const request: LeaveRequest = {
      id: this.dataService.generateId(),
      employeeId,
      leaveTypeId: dto.leaveTypeId,
      fromDate: dto.fromDate,
      toDate: dto.toDate,
      workingDays: dto.workingDays,
      reason: dto.reason,
      status: 'pending',
      createdAt: this.dataService.now(),
      updatedAt: this.dataService.now(),
    };
    this.dataService.addLeaveRequest(request);
    return request;
  }

  cancel(id: string): void {
    const request = this.getById(id);
    if (!request) return;
    this.dataService.updateLeaveRequest({
      ...request,
      status: 'cancelled',
      updatedAt: this.dataService.now(),
    });
  }

  approve(id: string, comments: string): void {
    const user = this.auth.user();
    if (!user) return;
    const request = this.getById(id);
    if (!request) return;
    this.dataService.updateLeaveRequest({
      ...request,
      status: 'approved',
      updatedAt: this.dataService.now(),
    });
    this.dataService.addLeaveApproval({
      id: this.dataService.generateId(),
      leaveRequestId: id,
      approverEmployeeId: user.employeeId,
      action: 'approved',
      comments,
      actionDate: this.dataService.now(),
    });
  }

  reject(id: string, comments: string): void {
    const user = this.auth.user();
    if (!user) return;
    const request = this.getById(id);
    if (!request) return;
    this.dataService.updateLeaveRequest({
      ...request,
      status: 'rejected',
      updatedAt: this.dataService.now(),
    });
    this.dataService.addLeaveApproval({
      id: this.dataService.generateId(),
      leaveRequestId: id,
      approverEmployeeId: user.employeeId,
      action: 'rejected',
      comments,
      actionDate: this.dataService.now(),
    });
  }

  canAccessDetail(requestId: string): boolean {
    const user = this.auth.user();
    if (!user) return false;
    if (this.auth.isHrAdmin()) return true;
    const request = this.getById(requestId);
    return request?.employeeId === user.employeeId;
  }

  getApprovals(leaveRequestId: string): LeaveApproval[] {
    return this.dataService.leaveApprovals.filter((a) => a.leaveRequestId === leaveRequestId);
  }

  getActiveEmployees(): Employee[] {
    return this.dataService.employees.filter((e) => e.isActive);
  }

  getDepartments(): Department[] {
    return this.dataService.departments.filter((d) => d.isActive);
  }

  getEmployeeName(employeeId: string): string {
    const emp = this.dataService.employees.find((e) => e.id === employeeId);
    return emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown';
  }

  getDepartmentName(departmentId: string): string {
    return this.dataService.departments.find((d) => d.id === departmentId)?.name ?? 'Unknown';
  }

  formatDate(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
}
