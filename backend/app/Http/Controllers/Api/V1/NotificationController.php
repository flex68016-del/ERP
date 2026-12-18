<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $notifications = $request->user()->notifications()
            ->latest()
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $notifications, 'message' => 'OK']);
    }

    public function markRead(Request $request, string $notification): JsonResponse
    {
        $request->user()->notifications()->where('id', $notification)->update(['read_at' => now()]);

        return response()->json(['data' => null, 'message' => 'Notification marquée lue.']);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications->markAsRead();

        return response()->json(['data' => null, 'message' => 'Toutes les notifications marquées lues.']);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json([
            'data' => ['unread' => $request->user()->unreadNotifications()->count()],
            'message' => 'OK',
        ]);
    }
}
