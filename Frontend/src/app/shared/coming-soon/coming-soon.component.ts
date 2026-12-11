import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

/**
 * Placeholder for pages that are linked in the menu but not built yet
 * (e.g. Prescriptions, Lab Results, Billing). Reads its heading and text
 * from the route's `title` and `data.description`.
 */
@Component({
  selector: 'app-coming-soon',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="p-6 md:p-10">
      <div class="max-w-xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <div class="mx-auto mb-4 w-14 h-14 rounded-full bg-teal-50 flex items-center justify-center">
          <i class="fas fa-tools text-teal-600 text-xl" aria-hidden="true"></i>
        </div>
        <h1 class="text-2xl font-bold text-gray-900 mb-2">{{ title }}</h1>
        <p class="text-gray-600 mb-6">{{ description }}</p>
        <a [routerLink]="backLink"
           class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700">
          <i class="fas fa-arrow-left" aria-hidden="true"></i> {{ backLabel }}
        </a>
      </div>
    </div>
  `
})
export class ComingSoonComponent {
  private route = inject(ActivatedRoute);
  title = this.route.snapshot.title || 'Coming soon';
  description: string = this.route.snapshot.data['description']
    || 'This section is not available yet. Please check back later.';
  backLink: string = this.route.snapshot.data['backLink'] || '/user/dashboard';
  backLabel: string = this.route.snapshot.data['backLabel'] || 'Back to dashboard';
}
