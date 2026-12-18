<?php

namespace App\Policies;

use App\Models\Brand;
use App\Models\User;

class BrandPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('products.view') || $user->can('products.manage');
    }

    public function view(User $user, Brand $brand): bool
    {
        return $this->viewAny($user);
    }

    public function create(User $user): bool
    {
        return $user->can('products.manage');
    }

    public function update(User $user, Brand $brand): bool
    {
        return $user->can('products.manage');
    }

    public function delete(User $user, Brand $brand): bool
    {
        return $user->can('products.manage');
    }
}
