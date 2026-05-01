import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role-guard';

export const LEAVE_REQUEST_ROUTES: Routes = [
  { path: '', redirectTo: 'my-leaves', pathMatch: 'full' },
  {
    path: 'apply',
    loadComponent: () => import('./apply-leave/apply-leave').then((m) => m.ApplyLeave),
  },
  {
    path: 'my-leaves',
    loadComponent: () => import('./my-leaves/my-leaves').then((m) => m.MyLeaves),
  },
  {
    path: 'approval-queue',
    canActivate: [roleGuard],
    data: { roles: ['hr_admin', 'manager'] },
    loadComponent: () => import('./approval-queue/approval-queue').then((m) => m.ApprovalQueue),
  },
  {
    path: ':id',
    loadComponent: () => import('./leave-detail/leave-detail').then((m) => m.LeaveDetail),
  },
];
