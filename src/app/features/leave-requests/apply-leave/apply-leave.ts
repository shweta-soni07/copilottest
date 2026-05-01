import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { Employee } from '../../../shared/interfaces/employee.interface';
import { LeaveType } from '../../../shared/interfaces/leave-type.interface';
import { LeaveRequestService } from '../leave-request';

@Component({
  selector: 'app-apply-leave',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCardModule,
    MatIconModule,
  ],
  templateUrl: './apply-leave.html',
  styleUrl: './apply-leave.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplyLeave implements OnInit {
  readonly auth = inject(Auth);
  private readonly service = inject(LeaveRequestService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly form = this.fb.group({
    leaveTypeId: ['', Validators.required],
    fromDate: [null as Date | null, Validators.required],
    toDate: [null as Date | null, Validators.required],
    reason: ['', Validators.required],
    employeeId: [''],
  });

  readonly leaveTypes = signal<LeaveType[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly today = new Date();

  private readonly formValues = toSignal(this.form.valueChanges, {
    initialValue: this.form.value,
  });

  readonly workingDays = computed(() => {
    const vals = this.formValues();
    const from = vals.fromDate as Date | null;
    const to = vals.toDate as Date | null;
    if (!from || !to) return 0;
    return this.service.calculateWorkingDays(
      this.service.formatDate(from),
      this.service.formatDate(to),
    );
  });

  readonly balanceSummary = computed(() => {
    const vals = this.formValues();
    const leaveTypeId = vals.leaveTypeId;
    if (!leaveTypeId) return null;
    const empId = this.auth.isHrAdmin() && vals.employeeId ? vals.employeeId : undefined;
    return this.service.getBalanceSummary(leaveTypeId, empId ?? undefined);
  });

  readonly noBalanceRecord = computed(() => {
    const vals = this.formValues();
    return !!vals.leaveTypeId && this.balanceSummary() === null;
  });

  ngOnInit(): void {
    this.leaveTypes.set(this.service.getLeaveTypes());
    if (this.auth.isHrAdmin()) {
      this.employees.set(this.service.getActiveEmployees());
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.service.submit({
      leaveTypeId: v.leaveTypeId!,
      fromDate: this.service.formatDate(v.fromDate as Date),
      toDate: this.service.formatDate(v.toDate as Date),
      workingDays: this.workingDays(),
      reason: v.reason!,
      employeeId: this.auth.isHrAdmin() && v.employeeId ? v.employeeId : undefined,
    });
    this.router.navigate(['/leave-requests/my-leaves']);
  }
}
