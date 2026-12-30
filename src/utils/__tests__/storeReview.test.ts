import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { maybeRequestStoreReview, STORE_REVIEW_LAST_AT_KEY } from '@/utils/storeReview';

describe('maybeRequestStoreReview', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    (StoreReview.hasAction as jest.Mock).mockResolvedValue(true);
  });

  it('does not prompt when fewer than 3 birthdays are saved', async () => {
    expect(await maybeRequestStoreReview(2, 1_000_000)).toBe(false);
    expect(StoreReview.requestReview).not.toHaveBeenCalled();
  });

  it('prompts once when 3+ birthdays exist and throttles for 365 days', async () => {
    const start = 1_700_000_000_000;
    expect(await maybeRequestStoreReview(3, start)).toBe(true);
    expect(StoreReview.requestReview).toHaveBeenCalledTimes(1);

    // 100 days later: throttled
    expect(await maybeRequestStoreReview(5, start + 100 * 86_400_000)).toBe(false);
    expect(StoreReview.requestReview).toHaveBeenCalledTimes(1);

    // 366 days later: allowed again
    expect(await maybeRequestStoreReview(5, start + 366 * 86_400_000)).toBe(true);
    expect(StoreReview.requestReview).toHaveBeenCalledTimes(2);
    expect(await AsyncStorage.getItem(STORE_REVIEW_LAST_AT_KEY)).toBe(String(start + 366 * 86_400_000));
  });
});
