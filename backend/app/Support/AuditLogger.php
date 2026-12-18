<?php

namespace App\Support;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

class AuditLogger
{
    private const HIDDEN_ATTRIBUTES = ['password', 'remember_token'];

    public function record(Model $model, string $action): AuditLog
    {
        $user = Auth::user();

        [$oldValues, $newValues] = match ($action) {
            'created' => [null, $this->sanitize($model->getAttributes())],
            'updated' => [$this->sanitize($model->getOriginal()), $this->sanitize($model->getChanges())],
            'deleted' => [$this->sanitize($model->getOriginal()), null],
            default => [null, null],
        };

        return AuditLog::query()->create([
            'user_id' => $user?->getKey(),
            'branch_id' => $user?->branch_id,
            'action' => $action,
            'auditable_type' => $model->getMorphClass(),
            'auditable_id' => $model->getKey(),
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'created_at' => now(),
        ]);
    }

    private function sanitize(array $values): array
    {
        return array_diff_key($values, array_flip(self::HIDDEN_ATTRIBUTES));
    }
}
