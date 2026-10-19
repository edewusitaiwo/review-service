import Review from './model.js';
import catchAsync from './utils/catchAsync.js';
import AppError from './utils/appError.js';
import axios from 'axios';
import mongoose from 'mongoose';
import { fetchProductReviews } from './services/reviewService.js';
import APIFeatures from './utils/apiFeatures.js';

export const createReview = catchAsync(async (req, res, next) => {
  const { product, rating, review } = req.body;

  if (!product) {
    return next(new AppError('Product ID is required', 400));
  }

  const token = req.headers.authorization;

  const productResponse = await axios.get(
    `${process.env.PRODUCT_SERVICE_URL}/api/v1/products/${product}`,
    {
      headers: {
        Authorization: token,
      },
    },
  );

  const userResponse = await axios.get(
    `${process.env.USER_SERVICE_URL}/api/v1/users/me`,
    {
      headers: {
        Authorization: token,
      },
    },
  );

  const user = userResponse.data.data.user;
  const productName = productResponse.data.data.product.name;

  const existingReview = await Review.findOne({
    user: req.user.id,
    product,
  });

  if (existingReview) {
    return next(new AppError('You have already reviewed this product', 400));
  }

  const newReview = await Review.create({
    user: {
      id: user._id,
      name: user.name,
      avatar: user.avatar,
    },
    product,
    productName,
    rating,
    review,
  });

  res.status(201).json({
    status: 'success',
    data: {
      review: newReview,
    },
  });
});

export const getReviews = catchAsync(async (req, res, next) => {
  let reviews = await Review.find()
    .populate('user', 'name avatar')
    .populate('product', '_id name')
    .sort('-createdAt');

  const features = new APIFeatures(reviews, req.query).filter().sort();

  reviews = await features.data;

  res.status(200).json({
    status: 'success',
    results: reviews.length,
    data: {
      reviews,
    },
  });
});

export const getProductReviews = catchAsync(async (req, res, next) => {
  const { productId } = req.params;

  const reviewData = await fetchProductReviews(productId);

  res.status(200).json({
    status: 'success',
    results: reviewData.reviews.length,
    data: {
      reviews: reviewData,
    },
  });
});

export const updateReview = catchAsync(async (req, res, next) => {
  const review = await Review.findById({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!review) {
    return next(
      new AppError('Review not found or you are not allowed to update it', 404),
    );
  }

  const updatedReview = await Review.findByIdAndUpdate(
    req.params.id,
    {
      rating: req.body.rating,
      review: req.body.review,
    },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  );

  res.status(200).json({
    status: 'success',
    data: {
      review: updatedReview,
    },
  });
});

export const deleteReview = catchAsync(async (req, res, next) => {
  const review = await Review.findByIdAndDelete({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!review) {
    return next(
      new AppError('Review not found or you are not allowed to delete it', 404),
    );
  }

  res.status(200).send();
});

export const getReviewDashboardStats = catchAsync(async (req, res) => {
  const [stats] = await Review.aggregate([
    {
      $group: {
        _id: null,

        totalReviews: {
          $sum: 1,
        },

        averageRating: {
          $avg: '$rating',
        },

        fiveStars: {
          $sum: {
            $cond: [{ $eq: ['$rating', 5] }, 1, 0],
          },
        },

        fourStars: {
          $sum: {
            $cond: [{ $eq: ['$rating', 4] }, 1, 0],
          },
        },

        threeStars: {
          $sum: {
            $cond: [{ $eq: ['$rating', 3] }, 1, 0],
          },
        },

        twoStars: {
          $sum: {
            $cond: [{ $eq: ['$rating', 2] }, 1, 0],
          },
        },

        oneStar: {
          $sum: {
            $cond: [{ $eq: ['$rating', 1] }, 1, 0],
          },
        },
      },
    },
  ]);

  const recentReviews = await Review.find()
    .sort({ createdAt: -1 })
    .populate('user', 'name')
    .populate('product', 'name');

  res.status(200).json({
    status: 'success',
    data: {
      stats: {
        totalReviews: stats?.totalReviews || 0,
        averageRating: Number((stats?.averageRating || 0).toFixed(1)),
        fiveStars: stats?.fiveStars || 0,
        fourStars: stats?.fourStars || 0,
        threeStars: stats?.threeStars || 0,
        twoStars: stats?.twoStars || 0,
        oneStar: stats?.oneStar || 0,
      },
      recentReviews,
    },
  });
});

export const getHighestRatedProducts = catchAsync(async (req, res, next) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 50);

  const highestRatedProducts = await Review.aggregate([
    {
      $group: {
        _id: '$product',

        averageRating: {
          $avg: '$rating',
        },

        reviewCount: {
          $sum: 1,
        },
      },
    },

    // Highest rating first
    {
      $sort: {
        averageRating: -1,
        reviewCount: -1,
      },
    },

    {
      $limit: limit,
    },
  ]);

  const productsWithNames = await Promise.all(
    highestRatedProducts.map(async (item) => {
      try {
        const response = await axios.get(
          `${process.env.PRODUCT_SERVICE_URL}/api/v1/products/${item._id}`,
        );

        const product = response.data.data.product;

        return {
          _id: item._id,
          images: product.images,
          name: product.name,
          averageRating: Number(item.averageRating.toFixed(1)),
          reviewCount: item.reviewCount,
        };
      } catch (err) {}
    }),
  );

  const validProducts = productsWithNames.filter(Boolean);

  res.status(200).json({
    status: 'success',

    results: validProducts.length,

    data: {
      highestRatedProducts: validProducts,
    },
  });
});
