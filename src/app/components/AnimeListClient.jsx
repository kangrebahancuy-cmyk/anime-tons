"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';

function AnimeCard({ anime, runtimeQuery = '' }) {
    return (
        <Link href={`/detail/${anime.slug}${runtimeQuery}`} className="group">
            <div className="aspect-[2/3] w-full overflow-hidden rounded-lg bg-neutral-800 relative">
                <img
                    src={anime.poster || 'https://placehold.co/400x600/252736/FFFFFF?text=No+Image'}
                    alt={anime.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 bg-neutral-700"
                    onError={(e) => { e.currentTarget.src = 'https://placehold.co/400x600/171717/ef4444?text=Error'; }}
                />
            </div>
            <h3 className="mt-2 text-sm font-medium text-neutral-200 truncate group-hover:text-pink-500">{anime.title}</h3>
            <p className="text-xs text-neutral-400">{anime.type || 'N/A'}</p>
        </Link>
    );
}

function Loader() {
    return <div className="col-span-full flex justify-center items-center py-8"><div className="w-10 h-10 border-4 border-neutral-700 border-t-pink-500 rounded-full animate-spin"></div></div>;
}

function LetterFilter({ selectedLetter, onLetterChange }) {
    return (
        <div className="flex flex-wrap justify-center gap-2 mb-8 max-w-2xl mx-auto">
            {Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index)).map((letter) => (
                <button
                    key={letter}
                    onClick={() => onLetterChange(letter)}
                    className={`w-10 h-10 flex items-center justify-center font-bold text-sm rounded-md transition-all ${selectedLetter === letter ? 'bg-pink-600 text-white shadow-lg' : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white'}`}
                >
                    {letter}
                </button>
            ))}
        </div>
    );
}

async function fetchAnimePage(page, letter, runtimeQuery = '') {
    try {
        const params = new URLSearchParams({ letter, page: page.toString() });
        const contextQuery = runtimeQuery.replace(/^\?/, '');
        if (contextQuery) new URLSearchParams(contextQuery).forEach((value, key) => params.set(key, value));
        const response = await fetch(`/api/public/list?${params.toString()}`);
        if (!response.ok) throw new Error(`Gagal mengambil data: ${response.status}`);
        const result = await response.json();
        return result.animes || [];
    } catch (error) {
        console.error("Gagal mengambil data anime:", error);
        return [];
    }
}

export default function AnimeListClient({ initialData, initialLetter, runtimeQuery = '' }) {
    const [animes, setAnimes] = useState(initialData || []);
    const [page, setPage] = useState(2);
    const [isLoading, setIsLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [selectedLetter, setSelectedLetter] = useState(initialLetter);
    const loaderRef = useRef(null);

    const handleLetterChange = useCallback(async (letter) => {
        if (letter === selectedLetter || isLoading) return;
        setSelectedLetter(letter);
        setIsLoading(true);
        setAnimes([]);
        setPage(1);
        setHasMore(true);
        const newAnimes = await fetchAnimePage(1, letter, runtimeQuery);
        setAnimes(newAnimes);
        setPage(2);
        if (newAnimes.length === 0) setHasMore(false);
        setIsLoading(false);
    }, [selectedLetter, isLoading, runtimeQuery]);

    const loadMoreAnimes = useCallback(async () => {
        if (isLoading || !hasMore) return;
        setIsLoading(true);
        const newAnimes = await fetchAnimePage(page, selectedLetter, runtimeQuery);
        if (newAnimes.length > 0) {
            setAnimes((previous) => [...previous, ...newAnimes]);
            setPage((previousPage) => previousPage + 1);
        } else {
            setHasMore(false);
        }
        setIsLoading(false);
    }, [page, selectedLetter, isLoading, hasMore, runtimeQuery]);

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) loadMoreAnimes();
        }, { rootMargin: '200px' });
        if (loaderRef.current) observer.observe(loaderRef.current);
        return () => observer.disconnect();
    }, [loadMoreAnimes]);

    return (
        <div>
            <LetterFilter selectedLetter={selectedLetter} onLetterChange={handleLetterChange} />
            {isLoading && animes.length === 0 ? <Loader /> : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6">
                    {animes.map((anime) => <AnimeCard key={`${anime.slug}-${anime.title}`} anime={anime} runtimeQuery={runtimeQuery} />)}
                </div>
            )}
            <div ref={loaderRef} className="h-10" />
            {isLoading && animes.length > 0 && hasMore && <Loader />}
            {!hasMore && !isLoading && <div className="col-span-full text-center text-neutral-500">Sudah mencapai akhir daftar untuk huruf '{selectedLetter}'.</div>}
        </div>
    );
}
