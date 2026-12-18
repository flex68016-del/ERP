<?php

namespace App\Models\Concerns;

use App\Support\AuditLogger;
use Illuminate\Database\Eloquent\Model;

trait Auditable
{
    public static function bootAuditable(): void
    {
        static::created(fn (Model $model) => app(AuditLogger::class)->record($model, 'created'));
        static::updated(fn (Model $model) => app(AuditLogger::class)->record($model, 'updated'));
        static::deleted(fn (Model $model) => app(AuditLogger::class)->record($model, 'deleted'));
    }
}
