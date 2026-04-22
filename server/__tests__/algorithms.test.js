const { retryWithBackoff, buildIdempotencyKey, reconcile } = require('../algorithms');

describe('Algorithms', () => {

  describe('retryWithBackoff', () => {
    it('succeeds on 3rd attempt', async () => {
      let attempts = 0;
      const mockFn = jest.fn(async () => {
        attempts++;
        if (attempts < 3) throw new Error('fail');
        return 'success';
      });

      const result = await retryWithBackoff(mockFn, 3);
      expect(result).toBe('success');
      expect(mockFn).toHaveBeenCalledTimes(3);
    });

    it('exhausts all retries and throws', async () => {
      const mockFn = jest.fn(async () => {
        throw new Error('always fail');
      });

      await expect(retryWithBackoff(mockFn, 3)).rejects.toThrow('always fail');
      expect(mockFn).toHaveBeenCalledTimes(3);
    }, 10000);
  });

  describe('buildIdempotencyKey', () => {
    it('is consistent with same amount and card', () => {
      const key1 = buildIdempotencyKey('100.00', '1234567812345678');
      const key2 = buildIdempotencyKey('100', ' 1234567812345678 ');
      expect(key1).toBe('100.00::1234567812345678');
      expect(key1).toBe(key2);
    });
  });

  describe('reconcile', () => {
    it('finds missing records', () => {
      const dbRecords = [{ id: '1', amount: '10.00' }, { id: '2', amount: '20.00' }];
      const processorRecords = [{ id: '1', amount: '10.00' }];
      
      const { missing, mismatched } = reconcile(dbRecords, processorRecords);
      expect(missing.length).toBe(1);
      expect(missing[0].id).toBe('2');
      expect(mismatched.length).toBe(0);
    });

    it('finds mismatched amounts', () => {
      const dbRecords = [{ id: '1', amount: '10.00' }];
      const processorRecords = [{ id: '1', amount: '15.00' }];
      
      const { missing, mismatched } = reconcile(dbRecords, processorRecords);
      expect(missing.length).toBe(0);
      expect(mismatched.length).toBe(1);
      expect(mismatched[0].id).toBe('1');
    });
  });
});
