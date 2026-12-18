<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContactMessageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $messages = ContactMessage::query()
            ->when($request->filled('unread'), fn ($q) => $q->where('is_read', false))
            ->latest()
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $messages, 'message' => 'OK']);
    }

    public function markRead(ContactMessage $contactMessage): JsonResponse
    {
        $contactMessage->update(['is_read' => true]);

        return response()->json(['data' => $contactMessage, 'message' => 'Message marqué lu.']);
    }

    public function destroy(ContactMessage $contactMessage): JsonResponse
    {
        $contactMessage->delete();

        return response()->json(['data' => null, 'message' => 'Message supprimé.']);
    }
}
