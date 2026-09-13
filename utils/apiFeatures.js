class APIFeatures {
  constructor(data, queryString) {
    this.data = data;
    this.queryString = queryString;
  }

  filter() {
    if (this.queryString.rating) {
      const rating = Number(this.queryString.rating);

      this.data = this.data.filter((review) => review.rating >= rating);
    }

    return this;
  }

  sort() {
    if (this.queryString.sort === 'rating') {
      this.data.sort((a, b) => a.rating - b.rating);
    }

    if (this.queryString.sort === '-rating') {
      this.data.sort((a, b) => b.rating - a.rating);
    }

    if (this.queryString.sort === 'createdAt') {
      this.data.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }

    if (this.queryString.sort === '-createdAt') {
      this.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return this;
  }
}

export default APIFeatures;
