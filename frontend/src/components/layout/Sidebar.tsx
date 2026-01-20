'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    HomeIcon,
    BanknotesIcon,
    ScaleIcon,
    CreditCardIcon,
    BoltIcon
} from '@heroicons/react/24/outline';
import clsx from 'clsx';

const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'Budgets', href: '/budget', icon: BanknotesIcon },
    { name: 'Escrow', href: '/escrow', icon: ScaleIcon },
    { name: 'Subscriptions', href: '/subscriptions', icon: CreditCardIcon },
    { name: 'Settlements', href: '/settlements', icon: BoltIcon },
];

export function Sidebar() {
    const pathname = usePathname();

    return (
        <div className="w-64 bg-card border-r border-border hidden md:flex flex-col">
            <Link href="/" className="h-16 flex items-center px-6 border-b border-border hover:bg-muted/50 transition-colors">
                <span className="text-xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
                    AgentPay Hub
                </span>
            </Link>

            <nav className="flex-1 px-4 py-6 space-y-1">
                {navigation.map((item) => {
                    const isActive = pathname === item.href || (item.href === '/dashboard' && pathname === '/dashboard');
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={clsx(
                                isActive
                                    ? 'bg-primary/10 text-primary'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                'group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors'
                            )}
                        >
                            <item.icon
                                className={clsx(
                                    isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                                    'mr-3 h-5 w-5 flex-shrink-0'
                                )}
                                aria-hidden="true"
                            />
                            {item.name}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-border">
                <div className="text-xs text-muted-foreground">
                    v0.5.0 (Phase 5)
                </div>
            </div>
        </div>
    );
}
