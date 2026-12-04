<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     * Mengorkestrasi pemanggilan seeder secara berurutan dan modular.
     */
    public function run(): void
    {
        $this->call([
            MasterWilayahSeeder::class,
            MasterTpsSeeder::class,
            MasterPartaiSeeder::class,
            UserPersonilSeeder::class,
            KeluargaPemilihSeeder::class,
            QuickCountWorkflowSeeder::class,
        ]);
    }
}
