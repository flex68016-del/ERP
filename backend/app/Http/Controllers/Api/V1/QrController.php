<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductUnit;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class QrController extends Controller
{
    /** Génère un QR code SVG pour un produit ou une unité. */
    public function svg(Request $request): Response
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:255'],
        ]);

        $code = trim($data['code']);
        $this->resolve($code); // 404 si inconnu

        $renderer = new ImageRenderer(new RendererStyle(300), new SvgImageBackEnd());
        $svg = (new Writer($renderer))->writeString($code);

        return response($svg, 200, ['Content-Type' => 'image/svg+xml']);
    }

    /** Résout un code scanné : produit (CHIMACO:P:{id}) ou unité (serial). */
    public function lookup(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:255'],
        ]);

        return response()->json(['data' => $this->resolve(trim($data['code'])), 'message' => 'OK']);
    }

    private function resolve(string $code): array
    {
        if (preg_match('/^CHIMACO:P:(\d+)$/', $code, $m)) {
            $product = Product::with(['brand:id,name', 'category:id,name'])->findOrFail((int) $m[1]);

            return [
                'type' => 'product',
                'id' => $product->id,
                'sku' => $product->sku,
                'name' => $product->name,
                'selling_price' => $product->selling_price,
                'brand' => $product->brand?->name,
                'category' => $product->category?->name,
            ];
        }

        $unit = ProductUnit::with(['product.brand:id,name', 'product.category:id,name', 'branch:id,name'])
            ->where('serial', $code)
            ->firstOrFail();

        return [
            'type' => 'unit',
            'id' => $unit->id,
            'serial' => $unit->serial,
            'status' => $unit->status,
            'branch' => $unit->branch?->name,
            'product' => [
                'id' => $unit->product->id,
                'sku' => $unit->product->sku,
                'name' => $unit->product->name,
                'selling_price' => $unit->product->selling_price,
                'brand' => $unit->product->brand?->name,
                'category' => $unit->product->category?->name,
            ],
        ];
    }
}
