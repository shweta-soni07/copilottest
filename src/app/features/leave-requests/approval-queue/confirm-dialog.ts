import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';

export interface ConfirmDialogData {
  title: string;
  message: string;
  showComments?: boolean;
  confirmLabel?: string;
  confirmColor?: 'primary' | 'warn' | 'accent';
}

export interface ConfirmDialogResult {
  confirmed: boolean;
  comments: string;
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule, MatInputModule, FormsModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p>{{ data.message }}</p>
      @if (data.showComments) {
        <mat-form-field class="full-width" style="margin-top: 8px;">
          <mat-label>Comments (optional)</mat-label>
          <textarea matInput [(ngModel)]="comments" rows="3"></textarea>
        </mat-form-field>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="{ confirmed: false, comments: '' }">Cancel</button>
      <button mat-raised-button [color]="data.confirmColor ?? 'primary'" (click)="confirm()">
        {{ data.confirmLabel ?? 'Confirm' }}
      </button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  comments = '';

  confirm(): void {
    this.dialogRef.close({ confirmed: true, comments: this.comments });
  }
}
