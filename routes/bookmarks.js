const express = require('express');
const Bookmark = require('../models/Bookmark');
const User = require('../models/User');
const router = express.Router();

function isAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect('/login');
}

// List bookmarks with pagination and search (full-page)
router.get('/', isAuthenticated, async (req, res) => {
  const { page = 1, limit = 3, search = '' } = req.query;
  const query = {
    user: req.user._id,
    $or: [
      { title: { $regex: search, $options: 'i' } },
      { url: { $regex: search, $options: 'i' } }
    ]
  };
  try {
    const bookmarks = await Bookmark.find(query)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ addedAt: -1 });
    const total = await Bookmark.countDocuments(query);
    res.render('bookmarks', {
      bookmarks,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
      search
    });
  } catch (err) {
    console.error('Error fetching bookmarks:', err);
    res.redirect('/bookmarks');
  }
});

// API endpoint for live search
router.get('/search', isAuthenticated, async (req, res) => {
  const { q = '' } = req.query;
  const query = {
    user: req.user._id,
    $or: [
      { title: { $regex: q, $options: 'i' } },
      { url: { $regex: q, $options: 'i' } }
    ]
  };
  try {
    const bookmarks = await Bookmark.find(query)
      .limit(3)
      .sort({ addedAt: -1 });
    res.json(bookmarks);
  } catch (err) {
    console.error('Error in search API:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

// Add bookmark
router.get('/add', isAuthenticated, (req, res) => {
  res.render('add', { error: null });
});

router.post('/add', isAuthenticated, async (req, res) => {
  const { title, url } = req.body;
  try {
    const user = await User.findById(req.user._id).populate('bookmarks');
    if (user.bookmarks.length >= 5) {
      return res.render('add', { error: 'Bookmark limit reached (max 5)' });
    }
    const bookmark = new Bookmark({ title, url, user: req.user._id });
    await bookmark.save();
    user.bookmarks.push(bookmark);
    await user.save();
    res.redirect('/bookmarks');
  } catch (err) {
    console.error('Error adding bookmark:', err);
    res.render('add', { error: 'Something went wrong. Please try again.' });
  }
});

// Edit bookmark
router.get('/edit/:id', isAuthenticated, async (req, res) => {
  try {
    const bookmark = await Bookmark.findOne({ _id: req.params.id, user: req.user._id });
    if (!bookmark) return res.redirect('/bookmarks');
    res.render('edit', { bookmark });
  } catch (err) {
    console.error('Error fetching bookmark for edit:', err);
    res.redirect('/bookmarks');
  }
});

router.post('/edit/:id', isAuthenticated, async (req, res) => {
  const { title, url } = req.body;
  try {
    await Bookmark.updateOne(
      { _id: req.params.id, user: req.user._id },
      { title, url }
    );
    res.redirect('/bookmarks');
  } catch (err) {
    console.error('Error updating bookmark:', err);
    res.redirect('/bookmarks');
  }
});

// Delete bookmark
router.get('/delete/:id', isAuthenticated, async (req, res) => {
  try {
    const bookmark = await Bookmark.findOne({ _id: req.params.id, user: req.user._id });
    if (!bookmark) return res.redirect('/bookmarks');
    await Bookmark.deleteOne({ _id: req.params.id, user: req.user._id });
    await User.updateOne({ _id: req.user._id }, { $pull: { bookmarks: req.params.id } });
    res.redirect('/bookmarks');
  } catch (err) {
    console.error('Error deleting bookmark:', err);
    res.redirect('/bookmarks');
  }
});

module.exports = router;