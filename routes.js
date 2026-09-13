import express from 'express';

import { protect, restrictTo } from './middelware.js';

import {
  createReview,
  deleteReview,
  getHighestRatedProducts,
  getProductReviews,
  getReviewDashboardStats,
  getReviews,
  updateReview,
} from './controller.js';

const router = express.Router();

router.route('/').get(getReviews).post(protect, createReview);

router.route('/admin/dashboard').get(protect, getReviewDashboardStats);

router
  .route('/admin/highest-rated-products')
  .get(protect, getHighestRatedProducts);

router.route('/product/:productId').get(getProductReviews);

router.route('/:id').patch(protect, updateReview).delete(protect, deleteReview);

export default router;
