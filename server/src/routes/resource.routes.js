const express = require('express');
const resourceController = require('../controllers/resource.controller');
const requireApiToken = require('../middleware/requireApiToken');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const {
  createResourceSchema,
  updateResourceSchema,
  changeResourceStatusSchema,
  listResourcesQuerySchema,
} = require('../validators/resource.validator');

const router = express.Router();

router.use(requireApiToken);
router.get('/summary', asyncHandler(resourceController.getSummary));
router.post('/', validate(createResourceSchema), asyncHandler(resourceController.createResource));
router.get('/', validate(listResourcesQuerySchema, 'query'), asyncHandler(resourceController.listResources));
router.get('/:id', asyncHandler(resourceController.getResource));
router.put('/:id', validate(updateResourceSchema), asyncHandler(resourceController.updateResource));
router.patch(
  '/:id/status',
  validate(changeResourceStatusSchema),
  asyncHandler(resourceController.changeResourceStatus)
);
router.delete('/:id', asyncHandler(resourceController.deleteResource));

module.exports = router;
