'use client';
import { startTransition, type FormEvent } from 'react';

/** React 19 form actions error par fields khaali kar dete hain — yeh submit handler values bachata hai */
export function noReset(act: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => act(fd));
  };
}
