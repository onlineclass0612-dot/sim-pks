@extends('errors.layout')

@section('code', '401')
@section('title', 'Belum Masuk')
@section('message', 'Silakan masuk terlebih dahulu untuk mengakses halaman ini.')

@section('action')
    <a href="{{ url('/login') }}" class="btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
            <polyline points="10 17 15 12 10 7"/>
            <line x1="15" y1="12" x2="3" y2="12"/>
        </svg>
        <span>Masuk</span>
    </a>
@endsection
