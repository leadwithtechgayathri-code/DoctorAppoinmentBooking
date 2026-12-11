import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toast.component.html',
  styleUrls: ['./toast.component.css']
})
export class ToastComponent {
  @Input() show = false;
  @Input() message = '';
  @Input() type: 'success' | 'error' | 'info' = 'info';
  @Input() duration = 3000; // ms
  @Output() closed = new EventEmitter<void>();

  timeout: any;

  ngOnChanges() {
    if (this.show) {
      clearTimeout(this.timeout);
      this.timeout = setTimeout(() => {
        this.close();
      }, this.duration);
    }
  }

  close() {
    this.show = false;
    this.closed.emit();
  }
} 