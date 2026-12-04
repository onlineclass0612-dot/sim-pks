<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('code') - @yield('title') | SIM PKS</title>
    <meta name="theme-color" content="#ea580c">
    <style>
        :root {
            color-scheme: light dark;
            --bg: #f5f5f5;
            --card: #ffffff;
            --border: #e5e5e5;
            --text: #171717;
            --muted: #525252;
            --accent: #ea580c;
            --accent-light: #f97316;
            --accent-hover: #c2410c;
            --shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.16);
        }

        @media (prefers-color-scheme: dark) {
            :root {
                --bg: #0a0a0a;
                --card: #171717;
                --border: #262626;
                --text: #f5f5f5;
                --muted: #a3a3a3;
                --accent: #ea580c;
                --accent-light: #fb923c;
                --accent-hover: #f97316;
                --shadow: 0 28px 70px -20px rgba(0, 0, 0, 0.72);
            }
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1.5rem;
            background-color: var(--bg);
            color: var(--text);
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            -webkit-font-smoothing: antialiased;
        }

        /* Desktop & Tablet (>= 640px): Persegi Panjang Lebar */
        .card {
            width: 100%;
            max-width: 960px;
            min-height: 380px;
            background-color: var(--card);
            border: 1px solid var(--border);
            border-radius: 1.75rem;
            padding: 3rem 4.5rem;
            text-align: center;
            box-shadow: var(--shadow);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
        }

        .brand {
            display: inline-flex;
            align-items: center;
            gap: 0.75rem;
            margin-bottom: 1.25rem;
        }

        .brand-logo {
            width: 2.5rem;
            height: 2.5rem;
            border-radius: 0.75rem;
            background-color: var(--accent);
            color: #ffffff;
            font-weight: 900;
            font-size: 0.9rem;
            letter-spacing: -0.02em;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }

        .brand-text {
            text-align: left;
            line-height: 1.2;
        }

        .brand-title {
            display: block;
            font-size: 1rem;
            font-weight: 800;
            color: var(--text);
        }

        .brand-sub {
            display: block;
            font-size: 0.6875rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: var(--accent);
        }

        .error-code {
            display: block;
            font-size: clamp(4.75rem, 10vw, 6.5rem);
            font-weight: 900;
            line-height: 0.95;
            letter-spacing: -0.04em;
            font-variant-numeric: tabular-nums;
            background: linear-gradient(135deg, var(--accent-light), var(--accent));
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            margin-bottom: 0.75rem;
        }

        h1 {
            font-size: clamp(1.5rem, 3.5vw, 1.875rem);
            font-weight: 800;
            letter-spacing: -0.02em;
            line-height: 1.25;
            margin-bottom: 0.5rem;
        }

        p {
            font-size: 1.0625rem;
            line-height: 1.55;
            color: var(--muted);
            max-width: 58ch;
            margin: 0 auto 2rem;
        }

        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.55rem;
            min-height: 48px;
            padding: 0.75rem 1.85rem;
            border-radius: 0.95rem;
            background-color: var(--accent);
            color: #ffffff;
            font-size: 0.9375rem;
            font-weight: 700;
            text-decoration: none;
            border: none;
            cursor: pointer;
            transition: background-color 0.15s ease, transform 0.1s ease;
        }

        .btn:hover {
            background-color: var(--accent-hover);
        }

        .btn:active {
            transform: scale(0.98);
        }

        .btn svg {
            width: 1.125rem;
            height: 1.125rem;
            flex-shrink: 0;
        }

        /* Mobile (< 640px): Persegi (1:1 Square) */
        @media (max-width: 639px) {
            .card {
                max-width: 400px;
                min-height: 0;
                aspect-ratio: 1 / 1;
                padding: 1.75rem 1.5rem;
                border-radius: 1.5rem;
            }

            .brand {
                margin-bottom: 0.875rem;
                gap: 0.625rem;
            }

            .brand-logo {
                width: 2.15rem;
                height: 2.15rem;
                font-size: 0.8rem;
            }

            .brand-title {
                font-size: 0.9rem;
            }

            .brand-sub {
                font-size: 0.625rem;
            }

            .error-code {
                font-size: clamp(3.75rem, 16vw, 4.75rem);
                margin-bottom: 0.5rem;
            }

            h1 {
                font-size: 1.35rem;
                margin-bottom: 0.4rem;
            }

            p {
                font-size: 0.875rem;
                max-width: 28ch;
                margin-bottom: 1.25rem;
            }

            .btn {
                min-height: 44px;
                padding: 0.625rem 1.5rem;
                font-size: 0.875rem;
            }
        }
    </style>
</head>
<body>
    <main class="card" role="main">
        <div class="brand">
            <span class="brand-logo">PKS</span>
            <span class="brand-text">
                <span class="brand-title">SIM PKS</span>
                <span class="brand-sub">Kab. Bondowoso</span>
            </span>
        </div>

        <div class="error-code">@yield('code')</div>

        <h1>@yield('title')</h1>
        <p>@yield('message')</p>

        @yield('action')
    </main>
</body>
</html>
