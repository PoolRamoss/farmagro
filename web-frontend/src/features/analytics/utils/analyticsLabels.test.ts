import { describe, expect, it } from 'vitest';
import { colorAt, deliveryStatusColor, deliveryStatusLabel, deliveryTypeLabel } from './analyticsLabels';

describe('analytics labels', () => {
  it('labels known delivery codes and keeps unknown codes as they arrive', () => {
    expect(deliveryStatusLabel('ON_THE_WAY')).toBe('En camino');
    expect(deliveryStatusLabel('LOST')).toBe('LOST');
    expect(deliveryStatusColor('DELIVERED', 0)).toBe('#16a34a');
    expect(deliveryStatusColor('LOST', 1)).toBe(colorAt(1));
    expect(deliveryTypeLabel('Pickup')).toBe('Recojo');
    expect(deliveryTypeLabel('Drone')).toBe('Drone');
  });
});
