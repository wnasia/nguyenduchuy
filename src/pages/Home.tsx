import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { getExcerpt, parsePostContent } from "@/lib/htmlUtils";
import { supabase } from "@/integrations/supabase/client";
import { usePageMeta } from "@/hooks/usePageMeta";
import BannerSlider from "@/components/BannerSlider";
import TopicSection from "@/components/home/TopicSection";
import LatestPosts from "@/components/home/LatestPosts";
import FeaturedPosts from "@/components/home/FeaturedPosts";
import TopicNav from "@/components/home/TopicNav";
import HomeUtilitiesSection from "@/components/home/HomeUtilitiesSection";

interface Post {
  id: string;
  title: string;
  excerpt: string;
  view_count: number;
  created_at: string;
  slug?: string | null;
  thumbnail_url?: string | null;
}

// Only the columns the home cards need. `content` is read once to derive
// excerpt/thumbnail on the client and is not kept in state.
const POST_COLUMNS = "id, title, slug, content, thumbnail_url, view_count, created_at, is_featured";
// Section sizes mirror the UI: latest = 1 main + 3 side + 2 bottom, featured = 4-card grid,
// topic = 1 featured + 4 list items (and the same 5 when a single topic is selected).
const LATEST_LIMIT = 6;
const FEATURED_LIMIT = 4;
const TOPIC_LIMIT = 5;
const EXCERPT_LENGTH = 160;

interface RawPost {
  id: string;
  title: string;
  slug: string | null;
  content: string | null;
  thumbnail_url: string | null;
  view_count: number;
  created_at: string;
}

const toPost = (p: RawPost): Post => {
  const content = p.content || '';
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    view_count: p.view_count,
    created_at: p.created_at,
    excerpt: getExcerpt(content, EXCERPT_LENGTH),
    thumbnail_url: p.thumbnail_url || parsePostContent(content).imageLinks?.[0] || null,
  };
};

interface Topic {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
}

const Home = () => {
  usePageMeta({
    title: "Chia sẻ câu chuyện của bạn - Huy's",
    description: "Nơi ấm áp để chia sẻ những câu chuyện đời thường, ký ức và khoảnh khắc quý giá; kèm tiện ích tra cứu mã số thuế, lịch âm, giá vàng.",
    path: "/",
  });
  const [topics, setTopics] = useState<Topic[]>([]);
  const [postsByTopic, setPostsByTopic] = useState<Record<string, Post[]>>({});
  const [latestPosts, setLatestPosts] = useState<Post[]>([]);
  const [featuredPosts, setFeaturedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Wave 1: independent queries in parallel.
      const [latestRes, featuredRes, topicsRes] = await Promise.all([
        supabase
          .from('posts')
          .select(POST_COLUMNS)
          .eq('status', 'approved')
          .order('created_at', { ascending: false })
          .limit(LATEST_LIMIT),
        supabase
          .from('posts')
          .select(POST_COLUMNS)
          .eq('status', 'approved')
          .eq('is_featured', true)
          .order('created_at', { ascending: false })
          .limit(FEATURED_LIMIT),
        supabase
          .from('topics')
          .select('id, name, slug, sort_order')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
      ]);

      if (latestRes.error) console.error('Error fetching latest posts:', latestRes.error);
      if (featuredRes.error) console.error('Error fetching featured posts:', featuredRes.error);
      if (topicsRes.error) console.error('Error fetching topics:', topicsRes.error);

      setLatestPosts((latestRes.data || []).map(toPost));

      const activeTopics = topicsRes.data || [];
      setTopics(activeTopics);

      // Wave 2: topic sections (latest TOPIC_LIMIT per topic) and the most-viewed
      // fallback when no post is flagged as featured.
      const needFallback = !featuredRes.data || featuredRes.data.length === 0;
      const [topicResults, fallbackRes] = await Promise.all([
        Promise.all(
          activeTopics.map(topic =>
            supabase
              .from('posts')
              .select(`${POST_COLUMNS}, post_topics!inner(topic_id)`)
              .eq('status', 'approved')
              .eq('post_topics.topic_id', topic.id)
              .order('created_at', { ascending: false })
              .limit(TOPIC_LIMIT)
          )
        ),
        needFallback
          ? supabase
              .from('posts')
              .select(POST_COLUMNS)
              .eq('status', 'approved')
              .order('view_count', { ascending: false })
              .limit(FEATURED_LIMIT)
          : Promise.resolve(null),
      ]);

      setFeaturedPosts(((needFallback ? fallbackRes?.data : featuredRes.data) || []).map(toPost));

      const topicPostMap: Record<string, Post[]> = {};
      activeTopics.forEach((topic, i) => {
        const res = topicResults[i];
        if (res.error) console.error(`Error fetching posts for topic ${topic.slug}:`, res.error);
        topicPostMap[topic.id] = (res.data || []).map(toPost);
      });
      setPostsByTopic(topicPostMap);
    } catch (error) {
      console.error('Error fetching homepage data:', error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const [searchParams] = useSearchParams();
  const topicSlug = searchParams.get("topic");

  // Sync ?topic=<slug> from URL to selectedTopicId
  useEffect(() => {
    if (!topics.length) return;
    if (topicSlug) {
      const found = topics.find(tp => tp.slug === topicSlug);
      setSelectedTopicId(found ? found.id : null);
    } else {
      setSelectedTopicId(null);
    }
  }, [topicSlug, topics]);

  // Get filtered posts for selected topic
  const getSelectedTopicPosts = () => {
    if (!selectedTopicId) return null;
    return postsByTopic[selectedTopicId] || [];
  };

  const selectedTopicPosts = getSelectedTopicPosts();
  const selectedTopic = topics.find(t => t.id === selectedTopicId);

  return (
    <div className="min-h-screen bg-background">
      <h1 className="sr-only">Huy's - Chia sẻ câu chuyện của bạn</h1>
      <BannerSlider />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Quick utilities: tax code, tax debt, lunar calendar */}
        {!selectedTopicId && <HomeUtilitiesSection />}

        {loading && (
          <div className="flex items-center justify-center py-16" role="status" aria-label="Đang tải">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
          </div>
        )}

        {/* Latest Posts */}
        {!selectedTopicId && <LatestPosts posts={latestPosts} />}

        {/* Featured Posts */}
        {!selectedTopicId && <FeaturedPosts posts={featuredPosts} />}

        {/* Topic Navigation */}
        {topics.length > 0 && (
          <TopicNav
            topics={topics}
            selectedTopicId={selectedTopicId}
          />
        )}

        {/* Show filtered topic posts or all topic sections */}
        {selectedTopicId && selectedTopicPosts ? (
          <TopicSection
            topicName={selectedTopic?.name || ''}
            topicSlug={selectedTopic?.slug}
            posts={selectedTopicPosts}
            showAll
          />
        ) : (
          !selectedTopicId && topics.map(topic => {
            const topicPosts = postsByTopic[topic.id] || [];
            if (topicPosts.length === 0) return null;
            return (
              <TopicSection
                key={topic.id}
                topicName={topic.name}
                topicSlug={topic.slug}
                posts={topicPosts}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

export default Home;
