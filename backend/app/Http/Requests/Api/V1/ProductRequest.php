<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if ($user === null) {
            return false;
        }

        return $user->can('products.manage');
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $productId = $this->route('product')?->id;
        $required = $this->isMethod('POST') ? 'required' : 'sometimes';

        return [
            'sku' => [$required, 'string', 'max:100', Rule::unique('products', 'sku')->ignore($productId)],
            'name' => [$required, 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'alpha_dash', Rule::unique('products', 'slug')->ignore($productId)],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'brand_id' => ['nullable', 'integer', 'exists:brands,id'],
            'supplier_id' => ['nullable', 'integer', 'exists:suppliers,id'],
            'manufacturer_reference' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'technical_specs' => ['nullable', 'array'],
            'purchase_price' => ['sometimes', 'numeric', 'min:0'],
            'selling_price' => [$required, 'numeric', 'min:0'],
            'promo_price' => ['nullable', 'numeric', 'min:0'],
            'min_stock' => ['sometimes', 'numeric', 'min:0'],
            'status' => ['sometimes', Rule::in(['active', 'discontinued', 'draft'])],
            'is_active' => ['sometimes', 'boolean'],
            'vehicle_compatibilities' => ['sometimes', 'array'],
            'vehicle_compatibilities.*.brand' => ['nullable', 'string', 'max:100'],
            'vehicle_compatibilities.*.model' => ['nullable', 'string', 'max:100'],
            'vehicle_compatibilities.*.engine_type' => ['nullable', 'string', 'max:100'],
            'vehicle_compatibilities.*.year_from' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'vehicle_compatibilities.*.year_to' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'images' => ['sometimes', 'array'],
            'images.*.path' => ['required_with:images', 'string', 'max:500'],
            'images.*.alt' => ['nullable', 'string', 'max:255'],
            'images.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->filled('name') && ! $this->filled('slug')) {
            $this->merge(['slug' => str($this->input('name'))->slug()->toString()]);
        }
    }
}
