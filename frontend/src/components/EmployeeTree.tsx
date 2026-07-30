'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';

type Department = 'Sales' | 'Marketing' | 'HR' | 'Accounts' | 'Management' | 'Support';

type Employee = {
  id: string;
  name: string;
  designation: string;
  department: Department;
  profileImage: string;
  email: string;
  phone: string;
  whatsapp: string;
  joinDate: string;
  employeeId: string;
  managerId?: string | null;
  branchOrder: number;
  active: boolean;
};

const departmentPalette: Record<Department, string> = {
  Sales: '#E08E3E',
  Marketing: '#B0568C',
  HR: '#4F9DDE',
  Accounts: '#2F8F6B',
  Management: '#D4AF37',
  Support: '#7A9B57',
};

// departmentLabels intentionally omitted — UI uses inline list for 'All' + departments

const levelPositions: Record<number, number[]> = {
  0: [0.5],
  1: [0.34, 0.66],
  2: [0.18, 0.5, 0.82],
  3: [0.12, 0.36, 0.64, 0.88],
  4: [0.08, 0.28, 0.5, 0.72, 0.92],
};

// Reversed vs. a typical org chart: the CEO (level 0) sits low, at the trunk,
// and each generation branches upward and outward into the leafy canopy —
// like the real tree in the reference artwork (roots/trunk low, fruit up top).
const levelY = [0.13, 0.275, 0.44, 0.615, 0.8];

const nodeSizes = [90, 82, 76, 70, 64];

const branchCurve = (from: { x: number; y: number }, to: { x: number; y: number }) => {
  const midY = from.y + Math.abs(to.y - from.y) * 0.45;
  return `M ${from.x} ${from.y} C ${from.x} ${midY} ${to.x} ${midY} ${to.x} ${to.y}`;
};

const EmployeeNode = memo(function EmployeeNode({
  node,
  xPct,
  yPct,
  size,
  isDimmed,
  isHighlighted,
  isMobile,
  onSelect,
}: {
  node: Employee;
  xPct: number;
  yPct: number;
  size: number;
  isDimmed: boolean;
  isHighlighted: boolean;
  isMobile: boolean;
  onSelect: (node: Employee) => void;
}) {
  const glow = isHighlighted ? 'shadow-[0_0_45px_rgba(95,169,72,0.4)]' : 'shadow-[0_18px_45px_rgba(0,0,0,0.14)]';
  return (
    <motion.button
      type="button"
      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 ring-1 ring-white/80 transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#5FA948]/35 ${glow}`}
      style={{
        left: `${xPct * 100}%`,
        top: `${yPct * 100}%`,
        width: `${size}px`,
        height: `${size}px`,
        opacity: isDimmed ? 0.32 : 1,
        zIndex: isHighlighted ? 30 : 20,
        transformStyle: 'preserve-3d',
        backfaceVisibility: 'hidden',
        boxShadow: '0 24px 90px rgba(20, 40, 25, 0.18)',
      }}
      initial={{ opacity: 0, scale: 0.78, y: 20 }}
      animate={{ opacity: isDimmed ? 0.32 : 1, scale: isHighlighted ? 1.06 : 1, y: 0 }}
      whileHover={{ scale: 1.12, y: -4 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      aria-label={`View profile for ${node.name}, ${node.designation}`}
      onClick={() => onSelect(node)}
    >
      {/* Twig — connects the "fruit" photo to the branch it hangs from */}
      <span
        className="pointer-events-none absolute left-1/2 bottom-full h-4 w-[5px] -translate-x-1/2 rounded-t-full bg-gradient-to-b from-[#8B5A2B] to-[#5C3A18]"
      />
      <span
        className="absolute inset-0 rounded-full border border-[#5FA948]/30 bg-gradient-to-br from-white to-[#F0F8E6]"
        style={{ boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 20px rgba(95,169,72,0.14)' }}
      />
      <img
        src={node.profileImage}
        alt={node.name}
        className="relative h-full w-full rounded-full object-cover"
      />
      <span
        className={`absolute left-1/2 top-[calc(100%+8px)] -translate-x-1/2 rounded-3xl border border-white/75 bg-white/70 text-center shadow-[0_22px_48px_rgba(0,0,0,0.16)] backdrop-blur-sm ${
          isMobile ? 'w-[86px] px-1.5 py-1' : 'w-[160px] sm:w-[200px] px-3 py-2'
        }`}
        style={{ display: 'grid', gap: '2px' }}
      >
        <span className={`font-semibold text-[#1F3A20] ${isMobile ? 'text-[9px] leading-tight line-clamp-1' : 'text-[12px]'}`}>{node.name}</span>
        <span className={`text-[#4E5D4A] ${isMobile ? 'text-[8px] leading-tight line-clamp-1' : 'text-[10px]'}`}>{node.designation}</span>
      </span>
    </motion.button>
  );
});

export default function EmployeeTree({ employees }: { employees: Employee[] }) {
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDepartment, setActiveDepartment] = useState<Department | 'All'>('All');
  // containerRef not required currently — kept for future enhancements

  // Mobile-only layout fix: the node photos and vertical rhythm below are
  // tuned for the fixed pixel sizes that work fine on tablet/desktop, but on
  // narrow phones the same sizes are too big for the shrunk container and
  // the branch levels sit too close together, so photos overlap. This flag
  // lets us shrink nodes and add breathing room ONLY under the sm breakpoint
  // (matches the existing `sm:` usage elsewhere in this file) — tablet and
  // desktop keep their original sizes and spacing untouched.
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const employeesById = useMemo(() => Object.fromEntries(employees.map((employee) => [employee.id, employee])), [employees]);

  const childrenByManager = useMemo(() => {
    return employees.reduce((map, employee) => {
      const parent = employee.managerId || 'root';
      const list = map.get(parent) || [];
      list.push(employee);
      map.set(parent, list);
      return map;
    }, new Map<string, Employee[]>());
  }, [employees]);

  const root = useMemo(() => employees.find((employee) => !employee.managerId), [employees]);

  const depthMap = useMemo(() => {
    const map = new Map<string, number>();
    function fillDepth(id: string, depth: number) {
      map.set(id, depth);
      const children = childrenByManager.get(id) ?? [];
      children.sort((a, b) => a.branchOrder - b.branchOrder).forEach((child) => fillDepth(child.id, depth + 1));
    }
    if (root) fillDepth(root.id, 0);
    return map;
  }, [childrenByManager, root]);

  const highlightedIds = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    return new Set(
      employees.filter((employee) => {
        const matchesDepartment = activeDepartment === 'All' || employee.department === activeDepartment;
        if (!matchesDepartment) return false;
        if (!normalized) return true;
        return (
          employee.name.toLowerCase().includes(normalized) ||
          employee.designation.toLowerCase().includes(normalized) ||
          employee.department.toLowerCase().includes(normalized)
        );
      }).map((employee) => employee.id),
    );
  }, [activeDepartment, employees, searchQuery]);

  const visibleEmployees = useMemo(() => {
    return employees.filter((employee) => employee.active || employee.id === selectedEmployee?.id);
  }, [employees, selectedEmployee]);

  const branchLinks = useMemo(() => {
    return visibleEmployees
      .filter((employee) => employee.managerId)
      .map((employee) => ({ parentId: employee.managerId!, childId: employee.id }));
  }, [visibleEmployees]);

  const searchCount = Array.from(highlightedIds).length;

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedEmployee(null);
      }
    },
    [setSelectedEmployee],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const treeNodes = useMemo(() => {
    // Mobile shrink factor for the photo circles only — tablet/desktop use
    // the original nodeSizes untouched.
    const mobileScale = 0.58;
    return visibleEmployees.map((employee) => {
      const level = depthMap.get(employee.id) ?? 0;
      const xPct = levelPositions[level]?.[employee.branchOrder] ?? 0.5;
      const yPct = levelY[level] ?? 0.8;
      const baseSize = nodeSizes[level] ?? 60;
      const size = isMobile ? Math.round(baseSize * mobileScale) : baseSize;
      const isHighlighted = highlightedIds.has(employee.id);
      const isDimmed = activeDepartment !== 'All' && employee.department !== activeDepartment && !isHighlighted;
      return { employee, level, xPct, yPct, size, isHighlighted, isDimmed };
    });
  }, [activeDepartment, depthMap, highlightedIds, isMobile, visibleEmployees]);

  const rootTrunkTopY = levelY[0] * 860 + 56;

  // Soft leafy canopy blobs — one cluster per branch level, sized and placed
  // from the real node positions so the foliage always wraps naturally
  // around whichever employees are currently visible.
  const canopyClusters = useMemo(() => {
    const byLevel = new Map<number, { x: number; y: number }[]>();
    treeNodes.forEach(({ level, xPct, yPct }) => {
      const list = byLevel.get(level) ?? [];
      list.push({ x: xPct * 1160, y: yPct * 860 });
      byLevel.set(level, list);
    });
    return Array.from(byLevel.entries()).map(([level, points]) => {
      const minX = Math.min(...points.map((p) => p.x));
      const maxX = Math.max(...points.map((p) => p.x));
      const avgY = points.reduce((sum, p) => sum + p.y, 0) / points.length;
      return {
        level,
        cx: (minX + maxX) / 2,
        cy: avgY - 6,
        rx: Math.max((maxX - minX) / 2 + 118, level === 0 ? 130 : 150),
        ry: level === 0 ? 118 : 132 - level * 6,
      };
    });
  }, [treeNodes]);

  return (
    <section id="team" className="bg-white px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-[1400px]">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <motion.p
            className="mb-4 inline-block rounded-full border border-[#CFE8B8] bg-[#F3FAEC] px-4 py-2 text-[11px] uppercase tracking-[0.28em] text-[#3F6B2C]"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >Premium Team Tree</motion.p>
          <motion.h2
            className="font-display text-3xl font-semibold text-[#1F3A20] sm:text-5xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05 }}
          >A living tree for your luxury creative team.</motion.h2>
          <motion.p
            className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#3C4B38]/85 sm:text-base"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
          >15 hand-picked professionals grown from one root, with a real bark trunk, a leafy canopy, premium glass-like profile cards, and silky motion for every interaction.</motion.p>
        </div>

        <div className="mb-8 grid gap-4 md:grid-cols-[1.5fr_1fr] md:items-end">
          <div className="space-y-4">
            <div className="rounded-[28px] border border-[#DCEAC9] bg-[#FBFDF7]/80 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.06)] backdrop-blur">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.3em] text-[#4C7A3B]">Search team</p>
                  <h3 className="mt-2 text-2xl font-semibold text-[#21392D]">Find anyone on the tree.</h3>
                </div>
                <div className="relative w-full sm:w-[320px]">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search by name, title or team"
                    className="w-full rounded-full border border-[#CFE3B6] bg-white/90 px-5 py-3 text-sm text-[#33402B] outline-none transition-shadow duration-300 focus:border-[#5FA948] focus:shadow-[0_0_0_4px_rgba(95,169,72,0.14)]"
                    aria-label="Search employee"
                  />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {(['All', 'Sales', 'Marketing', 'HR', 'Accounts', 'Management', 'Support'] as const).map((department) => (
                  <button
                    key={department}
                    type="button"
                    onClick={() => setActiveDepartment(department)}
                    className={`rounded-full border px-4 py-2 text-xs font-semibold transition duration-200 ${
                      activeDepartment === department
                        ? 'border-[#5FA948] bg-[#EAF6DE] text-[#2F5B23] shadow-sm'
                        : 'border-[#E3EDD5] bg-white text-[#5D624D] hover:border-[#9BC97C] hover:bg-[#F3FAEC]'
                    }`}
                  >
                    {department}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-3xl border border-[#DCEAC9] bg-white/90 p-5 text-center shadow-sm">
                <p className="text-3xl font-semibold text-[#21392D]">15</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-[#7A7A6E]">Team members</p>
              </div>
              <div className="rounded-3xl border border-[#DCEAC9] bg-white/90 p-5 text-center shadow-sm">
                <p className="text-3xl font-semibold text-[#21392D]">6</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-[#7A7A6E]">Departments</p>
              </div>
              <div className="rounded-3xl border border-[#DCEAC9] bg-white/90 p-5 text-center shadow-sm">
                <p className="text-3xl font-semibold text-[#21392D]">{searchCount}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-[#7A7A6E]">Matches</p>
              </div>
              <div className="rounded-3xl border border-[#DCEAC9] bg-white/90 p-5 text-center shadow-sm">
                <p className="text-3xl font-semibold text-[#21392D]">{activeDepartment === 'All' ? 'All' : activeDepartment}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-[#7A7A6E]">Active filter</p>
              </div>
            </div>
          </div>

          <div className="rounded-[32px] border border-[#DCEAC9] bg-[#F6FBF0] p-5 shadow-[0_34px_80px_rgba(76,122,59,0.14)]">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#4C7A3B]">Luxury tree details</p>
            <div className="mt-6 space-y-3 text-sm text-[#40513A]/90">
              <p>A real bark trunk and leafy canopy with responsive scaling.</p>
              <p>Touch-friendly avatar nodes with glassmorphism labels.</p>
              <p>Search highlights, department focus and premium motion.</p>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[40px] border border-[#DEEAC7] bg-[#F9FBF3] p-4 shadow-[0_36px_90px_rgba(54,36,18,0.08)] sm:p-6">
          <motion.div
            className="absolute inset-x-0 top-0 h-24 bg-[radial-gradient(circle_at_center,_rgba(95,169,72,0.14),_transparent_52%)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          />
          <div
            className="relative mx-auto h-[0] w-full max-w-[1160px] pb-[74%] sm:pb-[72%]"
            style={{ perspective: 1400, ...(isMobile ? { paddingBottom: '118%' } : {}) }}
          >
            <motion.div
              className="absolute inset-0"
              style={{ transformStyle: 'preserve-3d' }}
              initial={{ opacity: 0, rotateX: 10, rotateY: -8 }}
              animate={{ opacity: 1, rotateX: 0, rotateY: 0 }}
              whileHover={{ rotateX: 8, rotateY: -6 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="absolute inset-0 rounded-[32px] bg-[#F5F9EE] shadow-[inset_0_0_80px_rgba(122,155,87,0.2)]" />
              <div className="absolute inset-0 overflow-hidden rounded-[32px]">
                <svg
                viewBox="0 0 1160 860"
                preserveAspectRatio="xMidYMid slice"
                className="h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  {/* Bark — used for the trunk and every branch */}
                  <linearGradient id="barkGradient" x1="0%" x2="100%" y1="0%" y2="100%">
                    <stop offset="0%" stopColor="#C08A4E" />
                    <stop offset="45%" stopColor="#8B5A2B" />
                    <stop offset="100%" stopColor="#5C3A18" />
                  </linearGradient>
                  {/* Leaf — used for the canopy clusters */}
                  <radialGradient id="leafGradient" cx="50%" cy="38%" r="65%">
                    <stop offset="0%" stopColor="#9FE066" />
                    <stop offset="45%" stopColor="#5FA948" />
                    <stop offset="100%" stopColor="#2F7A16" />
                  </radialGradient>
                  <radialGradient id="trunkGlow" cx="50%" cy="50%" r="40%">
                    <stop offset="0%" stopColor="#DFF3C8" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#DFF3C8" stopOpacity="0" />
                  </radialGradient>
                  <filter id="canopyBlur" x="-60%" y="-60%" width="220%" height="220%">
                    <feGaussianBlur stdDeviation="20" />
                  </filter>
                </defs>

                {/* Leafy canopy — drawn first so trunk, branches and photos sit on top */}
                {canopyClusters.map((cluster) => (
                  <motion.ellipse
                    key={`canopy-${cluster.level}`}
                    cx={cluster.cx}
                    cy={cluster.cy}
                    rx={cluster.rx}
                    ry={cluster.ry}
                    fill="url(#leafGradient)"
                    opacity={0.85}
                    filter="url(#canopyBlur)"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 0.85, scale: 1 }}
                    transition={{ duration: 1, delay: 0.1 + cluster.level * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  />
                ))}

                {/* Root flare — small bark swells where the trunk meets the ground */}
                <path d="M 580 860 C 552 838 520 848 494 858" fill="none" stroke="url(#barkGradient)" strokeWidth="16" strokeLinecap="round" opacity={0.9} />
                <path d="M 580 860 C 608 838 640 848 666 858" fill="none" stroke="url(#barkGradient)" strokeWidth="16" strokeLinecap="round" opacity={0.9} />

                {/* Trunk — rises from the base up to the CEO, the "root" of the team */}
                <motion.path
                  d={`M 580 860 C 566 800 594 750 584 ${rootTrunkTopY} C 580 ${rootTrunkTopY - 7} 580 ${rootTrunkTopY - 14} 580 ${rootTrunkTopY - 18}`}
                  fill="none"
                  stroke="url(#barkGradient)"
                  strokeWidth="46"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.circle
                  cx="580"
                  cy={rootTrunkTopY - 24}
                  r="70"
                  fill="url(#trunkGlow)"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 1.2, delay: 0.4 }}
                />

                {branchLinks.map((link, index) => {
                  const parent = employeesById[link.parentId];
                  const child = employeesById[link.childId];
                  if (!parent || !child) return null;
                  const parentLevel = depthMap.get(parent.id);
                  const childLevel = depthMap.get(child.id);
                  const parentIndex = typeof parentLevel === 'number' ? parentLevel : 0;
                  const childIndex = typeof childLevel === 'number' ? childLevel : 0;
                  const parentX = (levelPositions[parentIndex]?.[parent.branchOrder] ?? 0.5) * 1160;
                  const parentY = (levelY[parentIndex] ?? 0.8) * 860 - 18;
                  const childX = (levelPositions[childIndex]?.[child.branchOrder] ?? 0.5) * 1160;
                  const childY = (levelY[childIndex] ?? 0.1) * 860 + 18;
                  return (
                    <g key={`branch-${link.childId}`}>
                      <motion.path
                        d={branchCurve({ x: parentX, y: parentY }, { x: childX, y: childY })}
                        fill="none"
                        stroke="url(#barkGradient)"
                        strokeWidth={16}
                        strokeLinecap="round"
                        opacity={0.22}
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 1.2, delay: 0.2 + index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      />
                      <motion.path
                        d={branchCurve({ x: parentX, y: parentY }, { x: childX, y: childY })}
                        fill="none"
                        stroke="rgba(92,66,19,0.9)"
                        strokeWidth={6}
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 1.2, delay: 0.25 + index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </g>
                  );
                })}
                {treeNodes.map(({ employee, xPct, yPct }, index) => {
                  const cx = xPct * 1160;
                  const cy = yPct * 860;
                  return (
                    <circle
                      key={`spark-${employee.id}`}
                      cx={cx + ((index % 3) * 18 - 12)}
                      cy={cy - 24}
                      r={6}
                      fill={departmentPalette[employee.department]}
                      opacity={0.18}
                    />
                  );
                })}
              </svg>
              </div>
              {treeNodes.map((node) => (
                <EmployeeNode
                  key={node.employee.id}
                  node={node.employee}
                  xPct={node.xPct}
                  yPct={node.yPct}
                  size={node.size}
                  isDimmed={node.isDimmed}
                  isHighlighted={node.isHighlighted}
                  isMobile={isMobile}
                  onSelect={setSelectedEmployee}
                />
              ))}
            </motion.div>
          </div>

          <motion.div
            className="pointer-events-none absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.2, delay: 0.35 }}
          >
            {[
              { left: '12%', top: '12%', size: 10, color: '#DCEE9D', delay: 0 },
              { left: '82%', top: '18%', size: 12, color: '#BADE7A', delay: 0.4 },
              { left: '24%', top: '82%', size: 8, color: '#E8F2C8', delay: 0.8 },
            ].map((spot, index) => (
              <motion.span
                key={index}
                className="absolute rounded-full"
                style={{ left: spot.left, top: spot.top, width: spot.size, height: spot.size, background: spot.color, opacity: 0.72 }}
                animate={{ y: [0, -14, 0], x: [0, 8, 0] }}
                transition={{ repeat: Infinity, duration: 6.2 + index * 0.8, ease: 'easeInOut', delay: spot.delay }}
              />
            ))}
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {selectedEmployee && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="w-full max-w-3xl rounded-[32px] border border-white/80 bg-white/95 p-6 shadow-[0_40px_120px_rgba(0,0,0,0.28)] backdrop-blur"
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.3em] text-[#4C7A3B]">Employee profile</p>
                  <h3 className="mt-3 text-3xl font-semibold text-[#173021]">{selectedEmployee.name}</h3>
                  <p className="mt-2 text-sm text-[#455146]">{selectedEmployee.designation} · {selectedEmployee.department}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEmployee(null)}
                  className="rounded-full border border-[#BFDCA0] bg-[#EEF7E2] px-5 py-3 text-sm font-semibold text-[#33531F] transition hover:bg-[#DFF0C9]"
                >
                  Close
                </button>
              </div>

              <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
                <div className="rounded-[32px] bg-[#F1F8E8] p-4 shadow-[0_20px_60px_rgba(95,169,72,0.16)]">
                  <img
                    src={selectedEmployee.profileImage}
                    alt={selectedEmployee.name}
                    className="h-full w-full rounded-[28px] object-cover"
                  />
                </div>
                <div className="space-y-4 rounded-[32px] border border-[#DCEAC9] bg-white/90 p-6 shadow-sm">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ProfileRow label="Email" value={selectedEmployee.email} />
                    <ProfileRow label="Phone" value={selectedEmployee.phone} />
                    <ProfileRow label="WhatsApp" value={selectedEmployee.whatsapp} />
                    <ProfileRow label="Join Date" value={selectedEmployee.joinDate} />
                    <ProfileRow label="Employee ID" value={selectedEmployee.employeeId} />
                  </div>
                  <div className="rounded-3xl bg-[#F3FAEC] p-4 text-sm text-[#3C4B38] shadow-[inset_0_0_30px_rgba(95,169,72,0.16)]">
                    <p className="font-semibold text-[#3F6B2C]">Bio</p>
                    <p className="mt-2 leading-7">A high-performing luxury specialist who brings strategic leadership, elegant customer journeys, and thoughtful team care to every branch.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-[#E1EDD0] bg-[#F9FBF3] p-4">
      <p className="text-[11px] uppercase tracking-[0.32em] text-[#5D8A46]">{label}</p>
      <p className="mt-2 font-semibold text-[#2E3B2B]">{value}</p>
    </div>
  );
}
