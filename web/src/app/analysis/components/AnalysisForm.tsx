'use client';

import * as React from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Define schema with Zod
const analysisFormSchema = z.object({
  country: z.string().min(1, 'Country is required'),
  product: z.string().min(1, 'Product is required'),
  year: z.string()
    .regex(/^\d{4}$/, 'Year must be a 4-digit number')
    .refine(
      (val) => {
        const year = parseInt(val);
        return year >= 2000 && year <= new Date().getFullYear();
      },
      'Year must be between 2000 and current year'
    ),
  threshold: z.string()
    .regex(/^\d+(\.\d+)?$/, 'Threshold must be a number')
    .refine(
      (val) => {
        const num = parseFloat(val);
        return num > 0 && num <= 100;
      },
      'Threshold must be between 0 and 100'
    ),
});

type AnalysisFormData = z.infer<typeof analysisFormSchema>;

export type AnalysisFormProps = {
  onSubmit: (data: AnalysisFormData) => void;
  defaultValues?: Partial<AnalysisFormData>;
  isLoading?: boolean;
};

export function AnalysisForm({ onSubmit, defaultValues, isLoading }: AnalysisFormProps) {
  const form = useForm<AnalysisFormData>({
    resolver: zodResolver(analysisFormSchema),
    defaultValues: {
      country: defaultValues?.country || '',
      product: defaultValues?.product || '',
      year: defaultValues?.year || new Date().getFullYear().toString(),
      threshold: defaultValues?.threshold || '20',
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit(data);
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="country">
            Country
            {form.formState.errors.country && (
              <span className="text-red-500 text-sm ml-2">
                {form.formState.errors.country.message}
              </span>
            )}
          </Label>
          <Select
            value={form.watch('country')}
            onValueChange={(value) => form.setValue('country', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="usa">United States</SelectItem>
              <SelectItem value="chn">China</SelectItem>
              <SelectItem value="gbr">United Kingdom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="product">
            Product
            {form.formState.errors.product && (
              <span className="text-red-500 text-sm ml-2">
                {form.formState.errors.product.message}
              </span>
            )}
          </Label>
          <Select
            value={form.watch('product')}
            onValueChange={(value) => form.setValue('product', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select product" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="electronics">Electronics</SelectItem>
              <SelectItem value="textiles">Textiles</SelectItem>
              <SelectItem value="machinery">Machinery</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="year">
            Year
            {form.formState.errors.year && (
              <span className="text-red-500 text-sm ml-2">
                {form.formState.errors.year.message}
              </span>
            )}
          </Label>
          <Input
            id="year"
            {...form.register('year')}
            disabled={isLoading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="threshold">
            Threshold (%)
            {form.formState.errors.threshold && (
              <span className="text-red-500 text-sm ml-2">
                {form.formState.errors.threshold.message}
              </span>
            )}
          </Label>
          <Input
            id="threshold"
            {...form.register('threshold')}
            disabled={isLoading}
          />
        </div>
      </div>
    </form>
  );
}