<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStaffUser
{
    /** Réserve les routes admin aux comptes employés (User), pas aux clients (Customer). */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() instanceof User) {
            abort(403, 'Accès réservé au personnel.');
        }

        return $next($request);
    }
}
