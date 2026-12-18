<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class LowStockAlert extends Notification
{
    use Queueable;

    /** @param array<int, array{product:string, branch:string, quantity:float, min_stock:float}> $items */
    public function __construct(private readonly array $items) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Alertes stock bas',
            'message' => count($this->items).' produit(s) sous le seuil minimum.',
            'items' => $this->items,
            'url' => '/inventory',
        ];
    }
}
