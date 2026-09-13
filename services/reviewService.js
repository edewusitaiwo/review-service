import Review from '../model.js';
import mongoose from 'mongoose';

export const fetchProductReviews = async (productId) => {
  const [stats] = await Review.aggregate([
    {
      $match: {
        product: new mongoose.Types.ObjectId(productId),
      },
    },
    {
      $group: {
        _id: '$product',
        averageRating: { $avg: '$rating' },
        ratingsQuantity: { $sum: 1 },
      },
    },
  ]);

  const reviews = await Review.find({
    product: productId,
  }).sort({ createdAt: -1 });

  return {
    averageRating: Number((stats?.averageRating || 0).toFixed(1)),
    ratingsQuantity: stats?.ratingsQuantity || 0,
    reviews,
  };
};
